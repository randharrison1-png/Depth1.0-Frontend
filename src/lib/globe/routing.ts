/**
 * Sea routing over the global shipping-lane network, used to estimate where a ship is
 * after it leaves receiver coverage: from its last AIS report, along the lanes, toward
 * the destination port it broadcasts, timed by its broadcast ETA (or its last speed).
 */
import marnet from "./data/marnet.json";
import portRows from "./data/ports.json";
import type { LiveShip } from "./feeds";

type LngLat = [number, number];
type Edge = { to: number; nm: number; pts: LngLat[] };

const R_NM = 3440.065;
const rad = (d: number) => (d * Math.PI) / 180;

export function distNm(a: LngLat, b: LngLat) {
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R_NM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearing(a: LngLat, b: LngLat) {
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
  const x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) - Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// --- Graph: lane junctions are nodes, lane segments are edges ----------------------

type Graph = { nodes: LngLat[]; adj: Edge[][]; grid: Map<string, number[]> };
let graph: Graph | null = null;

function key(c: LngLat) {
  const lng = c[0] === 180 ? -180 : c[0]; // the lanes meet across the antimeridian
  return `${lng.toFixed(3)},${c[1].toFixed(3)}`;
}

function getGraph(): Graph {
  if (graph) return graph;
  const ids = new Map<string, number>();
  const nodes: LngLat[] = [];
  const adj: Edge[][] = [];
  const node = (c: LngLat) => {
    const k = key(c);
    let id = ids.get(k);
    if (id === undefined) {
      id = nodes.length;
      ids.set(k, id);
      nodes.push(c);
      adj.push([]);
    }
    return id;
  };
  for (const line of marnet as LngLat[][]) {
    if (line.length < 2) continue;
    const a = node(line[0]);
    const b = node(line[line.length - 1]);
    let nm = 0;
    for (let i = 1; i < line.length; i++) nm += Math.abs(line[i][0] - line[i - 1][0]) > 180 ? 0 : distNm(line[i - 1], line[i]);
    adj[a].push({ to: b, nm, pts: line });
    adj[b].push({ to: a, nm, pts: [...line].reverse() });
  }
  // 5-degree grid of nodes for nearest-node lookups.
  const grid = new Map<string, number[]>();
  nodes.forEach((c, i) => {
    const g = `${Math.floor(c[0] / 5)},${Math.floor(c[1] / 5)}`;
    (grid.get(g) ?? grid.set(g, []).get(g)!).push(i);
  });
  graph = { nodes, adj, grid };
  return graph;
}

function nearestNode(c: LngLat): number {
  const g = getGraph();
  const gx = Math.floor(c[0] / 5);
  const gy = Math.floor(c[1] / 5);
  let best = -1;
  let bestD = Infinity;
  for (let r = 0; r <= 6 && (best < 0 || r <= 2); r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        let x = gx + dx;
        if (x < -36) x += 72;
        if (x >= 36) x -= 72;
        for (const i of g.grid.get(`${x},${gy + dy}`) ?? []) {
          const d = distNm(c, g.nodes[i]);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
      }
    }
  }
  return best;
}

/** Shortest lane distance from every node to `target`, with the next hop toward it. */
type Tree = { dist: Float64Array; next: Int32Array; via: (Edge | null)[] };
const trees = new Map<number, Tree>();

function treeTo(target: number): Tree {
  const hit = trees.get(target);
  if (hit) return hit;
  const g = getGraph();
  const n = g.nodes.length;
  const dist = new Float64Array(n).fill(Infinity);
  const next = new Int32Array(n).fill(-1);
  const via: (Edge | null)[] = new Array(n).fill(null);
  dist[target] = 0;
  // Binary heap of [dist, node].
  const heap: [number, number][] = [[0, target]];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d, u] = pop();
    if (d > dist[u]) continue;
    for (const e of g.adj[u]) {
      // Edges are symmetric, so walking from u to e.to means e.to reaches the target via u.
      const nd = d + e.nm;
      if (nd < dist[e.to]) {
        dist[e.to] = nd;
        next[e.to] = u;
        // The reverse edge (e.to -> u) carries the points in travel order.
        via[e.to] = g.adj[e.to].find((x) => x.to === u && x.nm === e.nm) ?? null;
        push([nd, e.to]);
      }
    }
  }
  const tree = { dist, next, via };
  trees.set(target, tree);
  if (trees.size > 800) trees.delete(trees.keys().next().value!);
  return tree;
}

/** Lane path (as points) from a position to a port, or null when no path is found. */
export function routeTo(from: LngLat, to: LngLat): { pts: LngLat[]; nm: number } | null {
  const a = nearestNode(from);
  const b = nearestNode(to);
  if (a < 0 || b < 0) return null;
  const t = treeTo(b);
  if (!Number.isFinite(t.dist[a])) return null;
  const pts: LngLat[] = [from];
  let u = a;
  let guard = 0;
  while (u !== b && guard++ < 5000) {
    const e = t.via[u];
    if (!e) break;
    pts.push(...e.pts);
    u = t.next[u];
  }
  pts.push(to);
  let nm = 0;
  for (let i = 1; i < pts.length; i++) nm += Math.abs(pts[i][0] - pts[i - 1][0]) > 180 ? 0 : distNm(pts[i - 1], pts[i]);
  return { pts, nm };
}

/** The point `nm` along a path, and the bearing of travel there. */
export function along(pts: LngLat[], nm: number): { at: LngLat; course: number } {
  let left = nm;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (Math.abs(b[0] - a[0]) > 180) continue;
    const d = distNm(a, b);
    if (d >= left && d > 0) {
      const f = left / d;
      return { at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], course: bearing(a, b) };
    }
    left -= d;
  }
  const n = pts.length;
  return { at: pts[n - 1], course: n > 1 ? bearing(pts[n - 2], pts[n - 1]) : 0 };
}

// --- Ports --------------------------------------------------------------------

export type Port = { code: string; name: string; at: LngLat };
type PortRow = [string, string, string, string, number, number, string];
let portIndex: { byCode: Map<string, Port>; byName: [string, Port][] } | null = null;

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, "");

function ports() {
  if (portIndex) return portIndex;
  const byCode = new Map<string, Port>();
  const byName: [string, Port][] = [];
  for (const [code, name, city, alias, lng, lat, unlocs] of portRows as PortRow[]) {
    const p: Port = { code, name, at: [lng, lat] };
    byCode.set(code, p);
    for (const u of unlocs.split("|").filter(Boolean)) byCode.set(u, p);
    for (const n of [name, city, ...alias.split("|")]) {
      const k = norm(n);
      if (k.length >= 4) byName.push([k, p]);
    }
  }
  // Longest names first, so "PORT SAID" beats "SAID".
  byName.sort((a, b) => b[0].length - a[0].length);
  portIndex = { byCode, byName };
  return portIndex;
}

/**
 * Port from an AIS destination string: a UN/LOCODE ("NLRTM", "NL RTM"), a "from>to"
 * pair ("NLRTM>PTAVE"), or a port name ("JEBEL ALI").
 */
export function resolvePort(dest: string): Port | null {
  if (!dest) return null;
  const idx = ports();
  const part = dest.includes(">") ? dest.split(">").pop()! : dest;
  const code = part.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length === 5 && idx.byCode.has(code)) return idx.byCode.get(code)!;
  const k = norm(part);
  if (k.length < 4 || /^(FORORDERS|ORDERS|TBA|NONE|FISHING)/.test(k)) return null;
  for (const [name, p] of idx.byName) if (k === name) return p;
  for (const [name, p] of idx.byName) if (name.length >= 5 && k.includes(name)) return p;
  return null;
}

/** AIS ETA "MM-DD HH:mm" (UTC, no year) as epoch ms near `now`, or null. */
export function parseEta(eta: string | undefined, now: number): number | null {
  const m = eta?.match(/^(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (!m) return null;
  const [mo, d, h, mi] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const year = new Date(now).getUTCFullYear();
  for (const y of [year - 1, year, year + 1]) {
    const t = Date.UTC(y, mo - 1, d, h, mi);
    if (t > now - 30 * 86400_000 && t < now + 330 * 86400_000) return t;
  }
  return null;
}

// --- Estimating ships out of coverage -------------------------------------------

const portCache = new Map<string, Port | null>();
export function portFor(dest: string) {
  if (!portCache.has(dest)) {
    portCache.set(dest, resolvePort(dest));
    if (portCache.size > 20000) portCache.clear();
  }
  return portCache.get(dest)!;
}

/**
 * Where a ship that left coverage probably is now: along the lanes from its last report
 * toward its destination port, timed by its ETA when that gives a believable speed,
 * otherwise by its last speed. Returns null when there is nothing sound to go on.
 */
export function estimate(s: LiveShip, now: number): LiveShip | null {
  if (s.sog < 2 || s.navStat === 1 || s.navStat === 5) return null;
  const port = portFor(s.destination);
  if (!port) return null;
  const route = routeTo([s.lng, s.lat], port.at);
  if (!route || route.nm < 1) return null;
  const hours = (now - s.time) / 3600_000;
  let method: "eta" | "speed" = "speed";
  let nm = s.sog * hours;
  if (s.eta && s.eta > s.time) {
    const impliedKn = route.nm / ((s.eta - s.time) / 3600_000);
    if (impliedKn >= 3 && impliedKn <= 30) {
      method = "eta";
      nm = (route.nm * (now - s.time)) / (s.eta - s.time);
    }
  }
  nm = Math.min(nm, route.nm);
  const { at, course } = along(route.pts, nm);
  const arrived = nm >= route.nm;
  return {
    ...s,
    lat: Math.round(at[1] * 1e4) / 1e4,
    lng: Math.round(at[0] * 1e4) / 1e4,
    cog: Math.round(course),
    heading: Math.round(course),
    sog: arrived ? 0 : s.sog,
    navStat: arrived ? 5 : s.navStat,
    time: now,
    estimated: { lastSeen: s.time, lastLat: s.lat, lastLng: s.lng, port: port.name, portLat: port.at[1], portLng: port.at[0], method },
  };
}
