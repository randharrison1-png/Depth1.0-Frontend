"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Vessel, VesselType } from "@/lib/data/types";
import type { ImageryId } from "@/lib/globe/layers";
import type { GlobePoint, LayerId } from "@/lib/globe/types";
import { LayerPanel } from "./LayerPanel";
import { useGlobeLayers } from "./useGlobeLayers";
import { CHOKEPOINTS, LANES, TYPE_COLORS, TYPE_LABELS } from "@/lib/shipping/routes";
import { FleetSim, distanceKm, type ShipState } from "@/lib/shipping/sim";

const ShippingGlobe = dynamic(() => import("./ShippingGlobe"), {
  ssr: false,
  loading: () => <p className="label absolute inset-0 grid place-items-center">Loading globe</p>,
});

const ALL_TYPES: VesselType[] = ["crude", "product", "lng", "lpg", "container", "bulk"];
const TANKERS: VesselType[] = ["crude", "product", "lng", "lpg"];
const SPEEDS = [1, 60, 600, 3600] as const;

function countAt(sim: FleetSim, types: Set<VesselType>) {
  const out = new Map<string, { total: number; tankers: number; laden: number }>();
  CHOKEPOINTS.forEach((c) => out.set(c.id, { total: 0, tankers: 0, laden: 0 }));
  for (let i = 0; i < sim.vessels.length; i++) {
    const v = sim.vessels[i];
    if (!types.has(v.type)) continue;
    for (const c of CHOKEPOINTS) {
      if (Math.abs(sim.lat[i] - c.lat) > 6) continue;
      if (distanceKm(sim.lat[i], sim.lng[i], c.lat, c.lng) <= c.radiusKm) {
        const e = out.get(c.id)!;
        e.total++;
        if (TANKERS.includes(v.type)) e.tankers++;
        break;
      }
    }
  }
  return out;
}

export function ShippingView({ vessels }: { vessels: Vessel[] }) {
  const sim = useMemo(() => new FleetSim(vessels), [vessels]);
  const [visible, setVisible] = useState<Set<VesselType>>(() => new Set(ALL_TYPES));
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(600);
  const [selected, setSelected] = useState<number | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number; altitude?: number } | null>(null);
  const [query, setQuery] = useState("");
  const [counts, setCounts] = useState<ReturnType<typeof countAt>>(() => countAt(sim, new Set()));
  const [selState, setSelState] = useState<ShipState | null>(null);
  const [layers, setLayers] = useState<Set<LayerId>>(() => new Set<LayerId>(["weather", "energy", "exchanges"]));
  const [showSim, setShowSim] = useState(true);
  const [liveAis, setLiveAis] = useState(true);
  const [backdrop, setBackdrop] = useState<ImageryId | null>(null);
  const [feature, setFeature] = useState<GlobePoint | null>(null);
  const live = useGlobeLayers(layers, liveAis);

  const toggleLayer = (id: LayerId) => {
    setLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    // The drought layer is the soil-moisture image.
    if (id === "drought") setBackdrop((b) => (layers.has("drought") ? (b === "soil" ? null : b) : "soil"));
    if (id === "satellite" && layers.has("satellite") && backdrop !== "soil") setBackdrop(null);
    setFeature((f) => (f && f.layer === id ? null : f));
  };

  // Simulated clock: hours since reference, advancing at `speed`x real time.
  const clockState = useRef({ base: 0, startedAt: 0, speed: 600 });
  useEffect(() => {
    const now = performance.now();
    const cs = clockState.current;
    if (cs.startedAt) cs.base += ((now - cs.startedAt) / 3_600_000) * cs.speed;
    cs.startedAt = now;
    cs.speed = speed;
  }, [speed]);
  const clock = useCallback(() => {
    const cs = clockState.current;
    if (!cs.startedAt) return cs.base;
    return cs.base + ((performance.now() - cs.startedAt) / 3_600_000) * cs.speed;
  }, []);

  // Refresh side-panel numbers once a second.
  useEffect(() => {
    const refresh = () => {
      const t = clock();
      sim.update(t);
      setCounts(countAt(sim, visible));
      setSelState(selected !== null ? sim.state(selected, t) : null);
    };
    refresh();
    const id = setInterval(refresh, 1000);
    return () => clearInterval(id);
  }, [sim, clock, visible, selected]);

  // 30-day average per chokepoint, sampled from the fleet's schedule.
  const baseline = useMemo(() => {
    const probe = new FleetSim(vessels);
    const acc = new Map<string, number>();
    const tankerTypes = new Set<VesselType>(TANKERS);
    for (let d = 0; d < 30; d++) {
      probe.update(-d * 24);
      countAt(probe, tankerTypes).forEach((v, k) => acc.set(k, (acc.get(k) ?? 0) + v.tankers / 30));
    }
    return acc;
  }, [vessels]);

  // Alert when tanker traffic through a busy chokepoint falls more than 20% below its 30-day average.
  const alertKey = CHOKEPOINTS.filter((c) => {
    const avg = baseline.get(c.id) ?? 0;
    return avg >= 5 && (counts.get(c.id)?.tankers ?? 0) < avg * 0.8;
  })
    .map((c) => c.id)
    .join(",");
  const alerts = useMemo(() => new Set(alertKey ? alertKey.split(",") : []), [alertKey]);

  const byType = useMemo(() => {
    const m = new Map<VesselType, number>();
    vessels.forEach((v) => m.set(v.type, (m.get(v.type) ?? 0) + 1));
    return m;
  }, [vessels]);

  const sel = selected !== null ? sim.vessels[selected] : null;
  const lane = sel ? LANES[sel.route] : null;

  const results = useMemo(() => {
    const q = query.trim().toUpperCase();
    return sim.vessels
      .map((v, i) => ({ v, i }))
      .filter(({ v }) => visible.has(v.type) && (!q || v.name.includes(q) || v.mmsi.includes(q) || v.imo.includes(q)))
      .slice(0, 60);
  }, [sim, visible, query]);

  const toggle = (t: VesselType) =>
    setVisible((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });

  const selectVessel = (i: number) => {
    setSelected(i);
    sim.update(clock());
    setFocus({ lat: sim.lat[i], lng: sim.lng[i], altitude: 0.8 });
  };

  return (
    <div className="grid h-[calc(100vh-var(--header-height))] grid-cols-1 grid-rows-[minmax(360px,1fr)_auto] lg:grid-cols-[1fr_360px] lg:grid-rows-1">
      <div className="relative min-h-[360px] overflow-hidden border-b border-border lg:border-b-0 lg:border-r">
        <ShippingGlobe
          sim={sim}
          clock={clock}
          visibleTypes={visible}
          selected={selected}
          onSelect={setSelected}
          alertChokepoints={alerts}
          focus={focus}
          showSim={showSim}
          features={live.points}
          paths={live.paths}
          selectedFeature={feature}
          onSelectFeature={setFeature}
          backdrop={backdrop ? `/api/globe/imagery?id=${backdrop}` : null}
        />


        {/* Overlay: filters and time */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-10 flex flex-col gap-2 p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap gap-px">
            {ALL_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => toggle(t)}
                aria-pressed={visible.has(t)}
                className={`label flex h-8 cursor-pointer items-center gap-2 border px-2.5 ${visible.has(t) ? "border-border bg-surface text-primary!" : "border-border bg-background opacity-50"}`}
              >
                <span className="size-2" style={{ background: TYPE_COLORS[t] }} aria-hidden />
                {TYPE_LABELS[t]}
                <span className="numeric-data text-secondary">{byType.get(t) ?? 0}</span>
              </button>
            ))}
            <button onClick={() => setVisible(new Set(TANKERS))} className="label h-8 cursor-pointer border border-border bg-surface px-2.5 hover:text-primary">
              Tankers only
            </button>
            <button onClick={() => setVisible(new Set(ALL_TYPES))} className="label h-8 cursor-pointer border border-border bg-surface px-2.5 hover:text-primary">
              All
            </button>
            <button
              onClick={() => setLiveAis((v) => !v)}
              aria-pressed={liveAis}
              title={live.ships.error ? `Live AIS error: ${live.ships.error}` : `${live.ships.source ?? ""}`}
              className={`label ml-2 flex h-8 cursor-pointer items-center gap-2 border px-2.5 ${liveAis ? "border-inverted bg-inverted text-on-inverted!" : "border-border bg-background opacity-60"}`}
            >
              <span className={`size-2 ${live.ships.error ? "bg-signal" : liveAis ? "bg-background" : "bg-inactive"}`} aria-hidden />
              Live AIS
              <span className="numeric-data">{live.ships.points.length}</span>
            </button>
            <button
              onClick={() => setShowSim((v) => !v)}
              aria-pressed={showSim}
              className={`label h-8 cursor-pointer border px-2.5 ${showSim ? "border-border bg-surface text-primary!" : "border-border bg-background opacity-50"}`}
            >
              Simulated
            </button>
          </div>
          <div className="pointer-events-auto flex items-center gap-px">
            <span className="label mr-2">Sim speed</span>
            {SPEEDS.map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                aria-pressed={speed === s}
                className={`numeric-data h-8 cursor-pointer border px-2.5 text-xs ${speed === s ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-surface text-secondary hover:text-primary"}`}
              >
                {s === 1 ? "LIVE" : `${s}×`}
              </button>
            ))}
          </div>
        </div>
        <LayerPanel enabled={layers} onToggle={toggleLayer} status={live.status} backdrop={backdrop} onBackdrop={setBackdrop} />
        </div>
        <p className="label pointer-events-none absolute bottom-3 left-3 max-w-[70%]">
          {liveAis ? `Live AIS: ${live.ships.points.length} tankers and cargo ships, ${live.ships.coverage || "Baltic"}` : "Live AIS off"}
          {showSim ? " · elsewhere simulated lanes" : ""} · click any marker to inspect
        </p>
      </div>

      {/* Side panel */}
      <aside className="flex min-h-0 flex-col overflow-y-auto">
        <section className="border-b border-border p-4">
          <h2 className="label mb-2">Chokepoints · tankers now vs 30D avg · red = 20% below</h2>
          <table className="numeric-data w-full border-collapse text-[13px]">
            <tbody>
              {CHOKEPOINTS.map((c) => {
                const e = counts.get(c.id)!;
                const avg = baseline.get(c.id) ?? 0;
                const diff = avg ? e.tankers / avg - 1 : 0;
                const alert = alerts.has(c.id);
                return (
                  <tr key={c.id} className="cursor-pointer border-b border-border/60 hover:bg-elevated" onClick={() => setFocus({ lat: c.lat, lng: c.lng, altitude: 0.7 })}>
                    <td className={`py-1.5 font-sans ${alert ? "text-signal" : ""}`}>{c.name}</td>
                    <td className="py-1.5 text-right">{e.tankers}</td>
                    <td className="py-1.5 text-right text-secondary">{avg.toFixed(1)}</td>
                    <td className={`py-1.5 text-right ${alert ? "text-negative" : "text-secondary"}`}>
                      {diff >= 0 ? "+" : ""}
                      {(diff * 100).toFixed(0)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {feature && (
          <section className="border-b border-border p-4">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="label">{feature.kind}</h2>
              <button onClick={() => setFeature(null)} className="label cursor-pointer hover:text-primary">Clear</button>
            </div>
            <p className={`ticker mb-2 text-base ${feature.alert ? "text-signal" : ""}`}>{feature.name}</p>
            <dl className="numeric-data text-[12px]">
              {(feature.facts ?? []).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-border/60 py-1">
                  <dt className="label shrink-0">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-1">
                <dt className="label">Lat, lng</dt>
                <dd className="text-right">{feature.lat.toFixed(2)}, {feature.lng.toFixed(2)}</dd>
              </div>
            </dl>
            {feature.url && (
              <a href={feature.url} target="_blank" rel="noreferrer" className="label mt-2 inline-block underline hover:text-primary">
                Source
              </a>
            )}
          </section>
        )}

        {live.headlines.length > 0 && (
          <section className="border-b border-border p-4">
            <h2 className="label mb-2">Headlines · geopolitics and labor · 72 h</h2>
            <ul className="flex max-h-72 flex-col overflow-y-auto text-[12px]">
              {live.headlines.slice(0, 40).map((h) => (
                <li key={h.url} className="border-b border-border/60 py-1.5">
                  <a href={h.url} target="_blank" rel="noreferrer" className="hover:text-primary">
                    {h.title}
                  </a>
                  <p className="numeric-data mt-0.5 text-[11px] text-secondary">
                    {h.layer === "labor" ? "LABOR" : "GEO"}
                    {h.region ? ` · ${h.region.toUpperCase()}` : ""} · {h.source} · {h.time.slice(5, 16).replace("T", " ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="border-b border-border p-4">
          <h2 className="label mb-2">Vessel</h2>
          {sel && selState && lane ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <span className="ticker text-base">{sel.name}</span>
                <button onClick={() => setSelected(null)} className="label cursor-pointer hover:text-primary">Clear</button>
              </div>
              <dl className="numeric-data grid grid-cols-2 gap-x-4 text-[12px]">
                {(
                  [
                    ["Type", `${TYPE_LABELS[sel.type]} · ${sel.sizeClass}`],
                    ["Flag", sel.flag],
                    ["MMSI", sel.mmsi],
                    ["IMO", sel.imo],
                    ["DWT", sel.dwt.toLocaleString()],
                    ["Status", selState.laden ? "LADEN" : "BALLAST"],
                    ["Speed", `${sel.speedKn.toFixed(1)} KN`],
                    ["Heading", `${selState.heading.toFixed(0).padStart(3, "0")}°`],
                    ["Position", `${selState.lat.toFixed(2)}, ${selState.lng.toFixed(2)}`],
                    ["Destination", (selState.laden ? lane.to : lane.from).toUpperCase()],
                    ["Route", `${lane.from} – ${lane.to}`],
                    ["Leg done", `${(selState.legProgress * 100).toFixed(0)}%`],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="col-span-2 flex justify-between border-b border-border/60 py-1">
                    <dt className="label">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <p className="text-sm text-secondary">Click a ship on the globe or pick one below. Live AIS ships open in the panel above.</p>
          )}
        </section>

        <section className="flex min-h-64 flex-1 flex-col p-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SEARCH NAME, MMSI, IMO"
            aria-label="Search vessels"
            className="numeric-data mb-2 h-9 border border-border bg-background px-3 text-xs uppercase text-primary outline-none placeholder:text-inactive focus:border-primary"
          />
          <ul className="numeric-data flex flex-col text-[12px]">
            {results.map(({ v, i }) => (
              <li key={v.mmsi}>
                <button
                  onClick={() => selectVessel(i)}
                  className={`flex w-full cursor-pointer items-center gap-2 border-b border-border/60 py-1.5 text-left hover:bg-elevated ${selected === i ? "bg-elevated" : ""}`}
                >
                  <span className="size-2 shrink-0" style={{ background: TYPE_COLORS[v.type] }} aria-hidden />
                  <span className="truncate">{v.name}</span>
                  <span className="ml-auto shrink-0 text-secondary">{v.sizeClass}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
