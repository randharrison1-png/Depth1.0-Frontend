/**
 * Worldwide live AIS from Open Waters (openwaters.io), which merges AISHub, aisstream,
 * Norwegian and Finnish government feeds and volunteer receivers. Coverage is from
 * shore receivers, so ships far offshore are missing.
 *
 * Without a token, each request may cover at most 100 square degrees, so we ask for
 * a set of 10° x 10° boxes over the busiest shipping areas. With OPENWATERS_TOKEN on
 * the World plan, one request covers the whole globe.
 */
import type { LiveShip } from "./feeds";
import { along, parseEta, resolvePort, routeTo, type Port } from "./routing";

const BASE = "https://ais.openwaters.io/v1/vessels";
/** Open Waters keeps about 6 hours of last positions; older ships are dropped. */
const MAX_AGE_S = 6 * 3600;
/** Reports older than this mean the ship has left coverage, so we estimate where it is. */
const STALE_MS = 30 * 60_000;
const UA = "depth1-dashboard/1.0 (private market dashboard)";

/** [minLat, minLon, maxLat, maxLon], each at most 100 square degrees. Baltic is left to Digitraffic. */
export const OW_BOXES: [number, number, number, number][] = [
  // Europe and the Mediterranean
  [48, -6, 58, 4], [50, 4, 60, 14], [35, -12, 45, -2], [30, -6, 40, 4], [35, 4, 45, 14], [31, 14, 41, 24], [30, 24, 40, 34], [40, 28, 47, 42],
  // Suez, Red Sea, Gulf of Aden, Persian Gulf, Arabian Sea
  [20, 32, 30, 42], [10, 38, 20, 48], [8, 43, 18, 53], [22, 48, 32, 58], [15, 55, 25, 65],
  // India, Malacca, Singapore, Indonesia
  [5, 70, 15, 80], [12, 80, 22, 90], [-2, 95, 8, 105], [0, 103, 10, 113], [-10, 105, 0, 115],
  // China, Korea, Japan
  [10, 105, 20, 115], [18, 110, 28, 120], [28, 118, 38, 128], [30, 126, 40, 136], [33, 134, 43, 144],
  // Australia
  [-38, 140, -28, 150], [-25, 110, -15, 120],
  // Americas
  [24, -98, 31, -84], [5, -85, 15, -75], [15, -75, 25, -65], [30, -82, 40, -72], [38, -77, 45, -63], [30, -125, 40, -115], [40, -128, 50, -118],
  [-28, -50, -18, -40], [-40, -62, -30, -52],
  // Africa
  [0, 0, 10, 10], [-10, 5, 0, 15], [-38, 15, -28, 25], [-35, 25, -25, 35],
];

type OwFeature = {
  geometry: { coordinates: [number, number] } | null;
  properties: {
    mmsi: number;
    kind: string;
    name?: string;
    imo?: number;
    type?: number;
    sog?: number;
    cog?: number;
    heading?: number;
    nav_status?: number;
    destination?: string;
    draught?: number;
    eta?: string;
    seen: string;
  };
};

async function getBox(bbox: string, token: string | undefined): Promise<OwFeature[]> {
  const headers: Record<string, string> = { "User-Agent": UA, Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}?bbox=${bbox}&kind=vessel&max_age=${MAX_AGE_S}`, { headers, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (!res.ok) throw new Error(`openwaters ${res.status} ${(await res.text()).slice(0, 80)}`);
  return ((await res.json()) as { features: OwFeature[] }).features ?? [];
}

function category(t: number | undefined): LiveShip["category"] | null {
  if (t === undefined || t === 0) return "other";
  if (t >= 80 && t <= 89) return "tanker";
  if (t >= 70 && t <= 79) return "cargo";
  return null; // fishing, tugs, passenger, pleasure craft and so on
}

function toShip(f: OwFeature): LiveShip | null {
  const p = f.properties;
  if (!f.geometry || p.kind !== "vessel") return null;
  const cat = category(p.type);
  if (!cat) return null;
  const [lng, lat] = f.geometry.coordinates;
  return {
    mmsi: String(p.mmsi),
    name: (p.name || `MMSI ${p.mmsi}`).trim(),
    imo: p.imo ? String(p.imo) : "",
    category: cat,
    shipType: p.type ?? 0,
    lat: Math.round(lat * 1e5) / 1e5,
    lng: Math.round(lng * 1e5) / 1e5,
    sog: p.sog ?? 0,
    cog: p.cog ?? p.heading ?? 0,
    heading: p.heading ?? 511,
    navStat: p.nav_status ?? 15,
    destination: (p.destination || "").trim(),
    draughtM: p.draught ?? null,
    time: Date.parse(p.seen) || Date.now(),
    eta: parseEta(p.eta, Date.now()),
  };
}

const portCache = new Map<string, Port | null>();
function portFor(dest: string) {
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

export async function fetchOpenWaters(token = process.env.OPENWATERS_TOKEN): Promise<{ ships: LiveShip[]; boxesFailed: number; estimated: number }> {
  let features: OwFeature[] | null = null;
  let failed = 0;
  if (token) {
    try {
      features = await getBox("-90,-180,90,180", token);
    } catch {
      features = null; // plan without "any area": fall back to boxes
    }
  }
  if (!features) {
    features = [];
    // A few requests at a time keeps us well under the 120 requests a minute limit.
    for (let i = 0; i < OW_BOXES.length; i += 4) {
      const batch = await Promise.allSettled(OW_BOXES.slice(i, i + 4).map((b) => getBox(b.join(","), token)));
      for (const r of batch) {
        if (r.status === "fulfilled") features.push(...r.value);
        else failed++;
      }
    }
    if (failed === OW_BOXES.length) throw new Error("openwaters: every request failed");
  }
  const byMmsi = new Map<string, LiveShip>();
  for (const f of features) {
    const s = toShip(f);
    if (s && (byMmsi.get(s.mmsi)?.time ?? 0) < s.time) byMmsi.set(s.mmsi, s);
  }
  const now = Date.now();
  const ships: LiveShip[] = [];
  let estimated = 0;
  for (const s of byMmsi.values()) {
    if (now - s.time <= STALE_MS) ships.push(s);
    else {
      const e = estimate(s, now);
      if (e) {
        ships.push(e);
        estimated++;
      }
    }
  }
  return { ships, boxesFailed: failed, estimated };
}
