"use client";

import { useEffect, useMemo, useState } from "react";
import type { LiveShip } from "@/lib/globe/feeds";
import { LAYER_BY_ID, LAYERS } from "@/lib/globe/layers";
import { EXCHANGES, exchangeOpen, REFERENCE_PATHS, REFERENCE_POINTS } from "@/lib/globe/reference";
import type { GlobePath, GlobePoint, LayerId, LayerPayload } from "@/lib/globe/types";

export type LayerStatus = { state: "idle" | "loading" | "ok" | "error"; count: number; updated?: string; error?: string; source?: string };
export type Headline = NonNullable<LayerPayload["headlines"]>[number] & { layer: LayerId };

const SERVER_LAYERS = new Set<LayerId>(["weather", "satellite", "economy", "geopolitics", "labor"]);

/** Aircraft from OpenSky, fetched by the browser (OpenSky refuses most cloud servers). */
async function fetchAir(signal: AbortSignal): Promise<LayerPayload> {
  const res = await fetch("https://opensky-network.org/api/states/all", { signal });
  if (!res.ok) throw new Error(`OpenSky ${res.status}${res.status === 429 ? " (daily anonymous limit reached)" : ""}`);
  const data = (await res.json()) as { time: number; states: (string | number | boolean | null)[][] | null };
  const states = (data.states ?? []).filter((s) => s[5] != null && s[6] != null && !s[8]);
  // Thin to at most 6,000 aircraft so the globe stays smooth.
  const step = Math.max(1, Math.ceil(states.length / 6000));
  const points: GlobePoint[] = [];
  for (let i = 0; i < states.length; i += step) {
    const s = states[i];
    const alt = typeof s[7] === "number" ? s[7] : 0;
    const spd = typeof s[9] === "number" ? s[9] : 0;
    points.push({
      id: `air-${s[0]}`,
      layer: "air",
      lat: s[6] as number,
      lng: s[5] as number,
      name: String(s[1] ?? "").trim() || String(s[0]).toUpperCase(),
      kind: "Aircraft",
      weight: 0.15,
      facts: [
        ["Registered in", String(s[2] ?? "")],
        ["Altitude", `${Math.round(alt * 3.281).toLocaleString()} ft`],
        ["Speed", `${Math.round(spd * 1.944)} kn`],
        ["Track", `${Math.round((s[10] as number) ?? 0)}°`],
      ],
    });
  }
  return { points, updated: new Date(data.time * 1000).toISOString(), source: `OpenSky Network (${states.length.toLocaleString()} airborne${step > 1 ? `, showing 1 in ${step}` : ""})` };
}

function shipPoint(s: LiveShip): GlobePoint {
  const ageMin = Math.max(0, Math.round((Date.now() - s.time) / 60_000));
  return {
    id: `ais-${s.mmsi}`,
    layer: "ships",
    lat: s.lat,
    lng: s.lng,
    name: s.name,
    kind: s.category === "tanker" ? "Tanker · live AIS" : "Cargo · live AIS",
    weight: s.category === "tanker" ? 0.55 : 0.35,
    facts: [
      ["MMSI", s.mmsi],
      ["IMO", s.imo || "n/a"],
      ["AIS type", String(s.shipType)],
      ["Speed", `${s.sog.toFixed(1)} KN`],
      ["Course", `${s.cog.toFixed(0).padStart(3, "0")}°`],
      ["Destination", s.destination || "n/a"],
      ["Draught", s.draughtM ? `${s.draughtM.toFixed(1)} m` : "n/a"],
      ["Position", `${s.lat.toFixed(3)}, ${s.lng.toFixed(3)}`],
      ["Report age", `${ageMin} min`],
    ],
  };
}

/**
 * Loads every enabled layer and keeps live ones refreshed.
 * Returns the merged points and paths for the globe, per-layer status and headlines.
 */
export function useGlobeLayers(enabled: Set<LayerId>, liveShips: boolean) {
  const [payloads, setPayloads] = useState<Partial<Record<LayerId, LayerPayload>>>({});
  const [status, setStatus] = useState<Partial<Record<LayerId, LayerStatus>>>({});
  const [ships, setShips] = useState<{ points: GlobePoint[]; coverage: string; updated?: string; error?: string; source?: string }>({ points: [], coverage: "" });
  const [minute, setMinute] = useState(0);

  // Session clock for exchange open/closed state (starts after mount; 0 = not yet known).
  useEffect(() => {
    const tick = () => setMinute(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  // Live layers: fetch on enable, then on each layer's interval.
  const liveKey = [...enabled].filter((id) => SERVER_LAYERS.has(id) || id === "air").sort().join(",");
  useEffect(() => {
    const ids = (liveKey ? liveKey.split(",") : []) as LayerId[];
    const ctrl = new AbortController();
    const timers: ReturnType<typeof setInterval>[] = [];
    for (const id of ids) {
      const load = async () => {
        setStatus((s) => ({ ...s, [id]: { ...(s[id] ?? { count: 0 }), state: s[id]?.state === "ok" ? "ok" : "loading" } }));
        try {
          const payload =
            id === "air"
              ? await fetchAir(ctrl.signal)
              : await fetch(`/api/globe/${id}`, { signal: ctrl.signal }).then((r) => {
                  if (!r.ok) throw new Error(`HTTP ${r.status}`);
                  return r.json() as Promise<LayerPayload>;
                });
          setPayloads((p) => ({ ...p, [id]: payload }));
          setStatus((s) => ({
            ...s,
            [id]: { state: payload.error && !payload.points.length ? "error" : "ok", count: payload.points.length, updated: payload.updated, error: payload.error, source: payload.source },
          }));
        } catch (e) {
          if (ctrl.signal.aborted) return;
          setStatus((s) => ({ ...s, [id]: { state: "error", count: s[id]?.count ?? 0, error: e instanceof Error ? e.message : String(e) } }));
        }
      };
      // Both news layers hit GDELT, which allows one request per 5 s: start labor later.
      const delay = id === "labor" && ids.includes("geopolitics") ? 7000 : 0;
      const first = setTimeout(load, delay);
      timers.push(first as unknown as ReturnType<typeof setInterval>);
      timers.push(setInterval(load, LAYER_BY_ID[id].refreshMs ?? 15 * 60_000));
    }
    return () => {
      ctrl.abort();
      timers.forEach((t) => {
        clearInterval(t);
        clearTimeout(t);
      });
    };
  }, [liveKey]);

  // Live AIS ships, every minute.
  useEffect(() => {
    if (!liveShips) return;
    const ctrl = new AbortController();
    const load = async () => {
      try {
        const r = await fetch("/api/globe/ships", { signal: ctrl.signal });
        const d = (await r.json()) as { ships: LiveShip[]; updated: string; coverage: string; source: string; error?: string };
        setShips({ points: d.ships.map(shipPoint), coverage: d.coverage, updated: d.updated, error: d.error, source: d.source });
      } catch (e) {
        if (!ctrl.signal.aborted) setShips((s) => ({ ...s, error: e instanceof Error ? e.message : String(e) }));
      }
    };
    load();
    const id = setInterval(load, 60_000);
    return () => {
      ctrl.abort();
      clearInterval(id);
    };
  }, [liveShips]);

  const exchangePoints = useMemo<GlobePoint[]>(() => {
    if (!minute) return [];
    const at = new Date(minute);
    return EXCHANGES.map((ex) => {
      const open = exchangeOpen(ex, at);
      const local = new Intl.DateTimeFormat("en-GB", { timeZone: ex.tz, hour: "2-digit", minute: "2-digit", weekday: "short" }).format(at);
      return {
        id: `ex-${ex.id}`,
        layer: "exchanges",
        lat: ex.lat,
        lng: ex.lng,
        name: ex.name,
        kind: open ? "Exchange · OPEN" : "Exchange · closed",
        weight: open ? 0.4 + ex.weight * 0.6 : 0.25,
        facts: [
          ["Status", open ? "OPEN" : "CLOSED"],
          ["Local time", local],
          ["Session", `${ex.open}–${ex.close} local`],
          ["Products", ex.products],
          ["Note", "Holidays and lunch breaks not shown"],
        ],
      };
    });
  }, [minute]);

  const points = useMemo(() => {
    const out: GlobePoint[] = [];
    if (liveShips) out.push(...ships.points);
    for (const l of LAYERS) {
      if (!enabled.has(l.id)) continue;
      if (l.id === "exchanges") out.push(...exchangePoints);
      else if (REFERENCE_POINTS[l.id]) out.push(...REFERENCE_POINTS[l.id]!);
      const live = payloads[l.id];
      if (live) out.push(...live.points);
    }
    return out;
  }, [enabled, payloads, exchangePoints, ships.points, liveShips]);

  const paths = useMemo(() => {
    const out: GlobePath[] = [];
    for (const l of LAYERS) if (enabled.has(l.id) && REFERENCE_PATHS[l.id]) out.push(...REFERENCE_PATHS[l.id]!);
    return out;
  }, [enabled]);

  const headlines = useMemo(() => {
    const out: Headline[] = [];
    for (const id of ["geopolitics", "labor"] as LayerId[]) {
      if (!enabled.has(id)) continue;
      for (const h of payloads[id]?.headlines ?? []) out.push({ ...h, layer: id });
    }
    return out.sort((a, b) => b.time.localeCompare(a.time));
  }, [enabled, payloads]);

  // Reference layers report their static counts.
  const fullStatus = useMemo(() => {
    const s: Partial<Record<LayerId, LayerStatus>> = { ...status };
    for (const l of LAYERS) {
      if (l.id === "exchanges") s[l.id] = { state: "ok", count: exchangePoints.filter((p) => p.kind.includes("OPEN")).length, source: l.source };
      else if (l.mode === "reference") s[l.id] = { state: "ok", count: (REFERENCE_POINTS[l.id]?.length ?? 0) + (REFERENCE_PATHS[l.id]?.length ?? 0), source: l.source };
      else if (l.mode === "imagery") s[l.id] = { state: "ok", count: 0, source: l.source };
    }
    return s;
  }, [status, exchangePoints]);

  return { points, paths, status: fullStatus, headlines, ships };
}
