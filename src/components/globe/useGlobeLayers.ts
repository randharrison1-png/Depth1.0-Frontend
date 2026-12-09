"use client";

import { useEffect, useMemo, useState } from "react";
import type { LiveShip } from "@/lib/globe/feeds";
import { LAYER_BY_ID, LAYERS } from "@/lib/globe/layers";
import type { GlobePoint, LayerId, LayerPayload } from "@/lib/globe/types";

export type LayerStatus = { state: "idle" | "loading" | "ok" | "error"; count: number; updated?: string; error?: string; source?: string };
export type Headline = NonNullable<LayerPayload["headlines"]>[number] & { layer: LayerId };

/** Positions seen for one ship during this visit, oldest first: [lat, lng, epoch ms]. */
export type Track = [number, number, number][];

const TRACK_POINTS = 120;

type ShipFeed = { ships: LiveShip[]; coverage: string; updated?: string; error?: string; source?: string; tracks: Map<string, Track> };

/**
 * Loads every enabled live layer and keeps it refreshed, plus live AIS ships every
 * minute. Ship tracks are built from the reports seen while the page is open.
 */
export function useGlobeLayers(enabled: Set<LayerId>) {
  const [payloads, setPayloads] = useState<Partial<Record<LayerId, LayerPayload>>>({});
  const [status, setStatus] = useState<Partial<Record<LayerId, LayerStatus>>>({});
  const [ships, setShips] = useState<ShipFeed>(() => ({ ships: [], coverage: "", tracks: new Map() }));

  const liveKey = [...enabled].filter((id) => LAYER_BY_ID[id]?.mode === "live").sort().join(",");
  useEffect(() => {
    const ids = (liveKey ? liveKey.split(",") : []) as LayerId[];
    const ctrl = new AbortController();
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const id of ids) {
      const load = async () => {
        setStatus((s) => ({ ...s, [id]: { ...(s[id] ?? { count: 0 }), state: s[id]?.state === "ok" ? "ok" : "loading" } }));
        try {
          const payload = await fetch(`/api/globe/${id}`, { signal: ctrl.signal }).then((r) => {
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
      timers.push(setTimeout(load, id === "labor" && ids.includes("geopolitics") ? 7000 : 0));
      timers.push(setInterval(load, LAYER_BY_ID[id].refreshMs ?? 15 * 60_000));
    }
    return () => {
      ctrl.abort();
      timers.forEach((t) => {
        clearTimeout(t);
        clearInterval(t);
      });
    };
  }, [liveKey]);

  // Live AIS, every minute. Each new report is appended to that ship's track. Ships
  // that leave coverage while the page is open are kept for a day, placed along the
  // shipping lanes toward their destination port.
  useEffect(() => {
    const ctrl = new AbortController();
    const lastReal = new Map<string, LiveShip>();
    const load = async () => {
      try {
        const r = await fetch("/api/globe/ships", { signal: ctrl.signal });
        const d = (await r.json()) as { ships: LiveShip[]; updated: string; coverage: string; source: string; error?: string };
        const now = Date.now();
        const present = new Set(d.ships.map((s) => s.mmsi));
        for (const s of d.ships) if (!s.estimated) lastReal.set(s.mmsi, s);
        const gone: LiveShip[] = [];
        const missing = [...lastReal.values()].filter((s) => !present.has(s.mmsi));
        if (missing.length) {
          const { estimate } = await import("@/lib/globe/routing");
          for (const s of missing) {
            if (now - s.time > 24 * 3600_000) {
              lastReal.delete(s.mmsi);
              continue;
            }
            const e = estimate(s, now);
            if (e) gone.push(e);
          }
        }
        const all = gone.length ? [...d.ships, ...gone] : d.ships;
        setShips((prev) => {
          const tracks = new Map(prev.tracks);
          for (const s of all) {
            if (s.estimated) continue; // tracks hold real reports only
            const t = tracks.get(s.mmsi) ?? [];
            const last = t[t.length - 1];
            if (!last || last[2] !== s.time) tracks.set(s.mmsi, [...t, [s.lat, s.lng, s.time] as [number, number, number]].slice(-TRACK_POINTS));
          }
          return { ships: all, coverage: d.coverage, updated: d.updated, error: d.error, source: d.source, tracks };
        });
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
  }, []);

  const points = useMemo(() => {
    const out: GlobePoint[] = [];
    for (const l of LAYERS) if (enabled.has(l.id) && payloads[l.id]) out.push(...payloads[l.id]!.points);
    return out;
  }, [enabled, payloads]);

  const headlines = useMemo(() => {
    const out: Headline[] = [];
    for (const id of ["geopolitics", "labor"] as LayerId[]) {
      if (!enabled.has(id)) continue;
      for (const h of payloads[id]?.headlines ?? []) out.push({ ...h, layer: id });
    }
    return out.sort((a, b) => b.time.localeCompare(a.time));
  }, [enabled, payloads]);

  const fullStatus = useMemo(() => {
    const s: Partial<Record<LayerId, LayerStatus>> = { ...status };
    for (const l of LAYERS) if (l.mode === "imagery") s[l.id] = { state: "ok", count: 0, source: l.source };
    return s;
  }, [status]);

  return { points, status: fullStatus, headlines, ships };
}
