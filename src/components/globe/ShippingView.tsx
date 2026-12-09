"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { LiveShip } from "@/lib/globe/feeds";
import type { ImageryId } from "@/lib/globe/layers";
import type { GlobePoint, LayerId } from "@/lib/globe/types";
import { LayerPanel } from "./LayerPanel";
import type { GlobePathLine, ShipCategory } from "./ShippingGlobe";
import { deadReckon } from "./shipMarkers";
import { useGlobeLayers } from "./useGlobeLayers";

const ShippingGlobe = dynamic(() => import("./ShippingGlobe"), {
  ssr: false,
  loading: () => (
    <p className="label absolute inset-0 grid place-items-center">
      Loading globe
    </p>
  ),
});

const CATS: { id: ShipCategory; label: string; tone: string }[] = [
  { id: "tanker", label: "Tankers", tone: "#F5F5F5" },
  { id: "cargo", label: "Cargo", tone: "#9A9A9A" },
  { id: "other", label: "Type unknown", tone: "#5E5E5E" },
];
const CAT_LABEL: Record<ShipCategory, string> = {
  tanker: "Tanker",
  cargo: "Cargo",
  other: "Type not reported",
};
const CAT_RANK: Record<ShipCategory, number> = {
  tanker: 0,
  cargo: 1,
  other: 2,
};
const NAV_STATUS: Record<number, string> = {
  0: "Under way",
  1: "At anchor",
  2: "Not under command",
  3: "Restricted",
  5: "Moored",
  7: "Fishing",
  8: "Sailing",
};
const PROJECT_MIN = 30;

function ago(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  return m < 1
    ? "just now"
    : m < 90
      ? `${m} min ago`
      : `${Math.round(m / 60)} h ago`;
}

export function ShippingView() {
  const [layers, setLayers] = useState<Set<LayerId>>(
    () => new Set<LayerId>(["weather"]),
  );
  const [cats, setCats] = useState<Set<ShipCategory>>(
    () => new Set<ShipCategory>(["tanker", "cargo", "other"]),
  );
  const [backdrop, setBackdrop] = useState<ImageryId | null>(null);
  const [feature, setFeature] = useState<GlobePoint | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{
    lat: number;
    lng: number;
    altitude?: number;
  } | null>(null);
  const [query, setQuery] = useState("");
  const [lanes, setLanes] = useState(true);
  const [tick, setTick] = useState(0);
  const live = useGlobeLayers(layers);
  const { ships, tracks } = live.ships;

  // Refresh the projected position in the side panel every 5 s.
  useEffect(() => {
    const tickNow = () => setTick(Date.now());
    const first = setTimeout(tickNow, 0);
    const id = setInterval(tickNow, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const toggleLayer = (id: LayerId) => {
    setLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    // The drought layer is the soil-moisture image.
    if (id === "drought")
      setBackdrop((b) =>
        layers.has("drought") ? (b === "soil" ? null : b) : "soil",
      );
    if (id === "satellite" && layers.has("satellite") && backdrop !== "soil")
      setBackdrop(null);
    setFeature((f) => (f && f.layer === id ? null : f));
  };

  const ship: LiveShip | null = useMemo(
    () => ships.find((s) => s.mmsi === selected) ?? null,
    [ships, selected],
  );
  const now = tick || (ship ? ship.time : 0);
  const projected = ship ? deadReckon(ship, now) : null;

  // Selected ship's way to its destination port along the shipping lanes.
  const [route, setRoute] = useState<{ mmsi: string; time: number; port: string; nm: number; coords: [number, number][] } | null>(null);
  useEffect(() => {
    if (!ship?.destination) return;
    let cancelled = false;
    import("@/lib/globe/routing").then(({ portFor, routeTo }) => {
      if (cancelled) return;
      const port = portFor(ship.destination);
      const from: [number, number] = ship.estimated ? [ship.estimated.lastLng, ship.estimated.lastLat] : [ship.lng, ship.lat];
      const r = port ? routeTo(from, port.at) : null;
      setRoute(r && port ? { mmsi: ship.mmsi, time: ship.time, port: port.name, nm: r.nm, coords: r.pts.map(([ln, la]) => [la, ln] as [number, number]) } : null);
    });
    return () => {
      cancelled = true;
    };
  }, [ship]);
  const shipRoute = route && ship && route.mmsi === ship.mmsi ? route : null;

  // Selected ship: track from reports seen this visit, then 30 minutes ahead on its course.
  const paths = useMemo<GlobePathLine[]>(() => {
    if (!ship || !projected) return [];
    const track = (tracks.get(ship.mmsi) ?? []).map(
      ([la, ln]) => [la, ln] as [number, number],
    );
    const out: GlobePathLine[] = [];
    if (shipRoute)
      out.push({
        id: "route",
        coords: shipRoute.coords,
        color: "rgba(120,120,120,0.9)",
        dash: true,
      });
    if (track.length)
      out.push({
        id: "track",
        coords: [...track, projected],
        color: "rgba(153,153,153,0.9)",
        dash: false,
      });
    if (ship.sog >= 0.5 && ship.navStat !== 1 && ship.navStat !== 5) {
      const ahead = deadReckon(
        {
          ...ship,
          lat: projected[0],
          lng: projected[1],
          time: now - PROJECT_MIN * 60_000,
        },
        now,
      );
      out.push({
        id: "ahead",
        coords: [projected, ahead],
        color: "rgba(245,245,245,0.9)",
        dash: true,
      });
    }
    return out;
  }, [ship, tracks, projected, now, shipRoute]);

  const estimatedCount = useMemo(() => ships.filter((s) => s.estimated).length, [ships]);
  const counts = useMemo(() => {
    const m = { tanker: 0, cargo: 0, other: 0 } as Record<ShipCategory, number>;
    ships.forEach((s) => m[s.category]++);
    return m;
  }, [ships]);

  const results = useMemo(() => {
    const q = query.trim().toUpperCase();
    return ships
      .filter(
        (s) =>
          cats.has(s.category) &&
          (!q ||
            s.name.toUpperCase().includes(q) ||
            s.mmsi.includes(q) ||
            s.imo.includes(q) ||
            s.destination.toUpperCase().includes(q)),
      )
      .sort((a, b) =>
        a.category === b.category
          ? b.sog - a.sog
          : CAT_RANK[a.category] - CAT_RANK[b.category],
      )
      .slice(0, 80);
  }, [ships, cats, query]);

  const toggleCat = (c: ShipCategory) =>
    setCats((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });

  const selectShip = (s: LiveShip) => {
    setFeature(null);
    setSelected(s.mmsi);
    const [lat, lng] = deadReckon(s, tick || s.time);
    setFocus({ lat, lng, altitude: 0.08 });
  };

  return (
    <div className="grid h-[calc(100vh-var(--header-height))] grid-cols-1 grid-rows-[minmax(360px,1fr)_auto] lg:grid-cols-[1fr_360px] lg:grid-rows-1">
      <div className="relative min-h-[360px] overflow-hidden border-b border-border lg:border-b-0 lg:border-r">
        <ShippingGlobe
          ships={ships}
          visibleCats={cats}
          selectedShip={selected}
          onSelectShip={(m) => {
            setSelected(m);
            if (m) setFeature(null);
          }}
          features={live.points}
          selectedFeature={feature}
          onSelectFeature={setFeature}
          paths={paths}
          backdrop={backdrop ? `/api/globe/imagery?id=${backdrop}` : null}
          focus={focus}
          showLanes={lanes}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-10 flex flex-col gap-2 p-3">
          <div className="pointer-events-auto flex flex-wrap items-center gap-px">
            <span
              className={`label mr-2 flex items-center gap-2 ${live.ships.error ? "text-signal" : ""}`}
            >
              <span
                className={`size-2 ${live.ships.error ? "bg-signal" : "bg-inverted"}`}
                aria-hidden
              />
              Live AIS
            </span>
            {CATS.map((c) => (
              <button
                key={c.id}
                onClick={() => toggleCat(c.id)}
                aria-pressed={cats.has(c.id)}
                className={`label flex h-8 cursor-pointer items-center gap-2 border px-2.5 ${cats.has(c.id) ? "border-border bg-surface text-primary!" : "border-border bg-background opacity-50"}`}
              >
                <span
                  className="size-2"
                  style={{ background: c.tone }}
                  aria-hidden
                />
                {c.label}
                <span className="numeric-data text-secondary">
                  {counts[c.id]}
                </span>
              </button>
            ))}
            <button
              onClick={() => setLanes((v) => !v)}
              aria-pressed={lanes}
              className={`label flex h-8 cursor-pointer items-center gap-2 border px-2.5 ${lanes ? "border-border bg-surface text-primary!" : "border-border bg-background opacity-50"}`}
            >
              <span className="h-px w-3 bg-[#7a7a7a]" aria-hidden />
              Lanes
            </button>
            {live.ships.coverage.startsWith("Baltic") && (
              <button
                onClick={() => setFocus({ lat: 59, lng: 22, altitude: 0.35 })}
                className="label h-8 cursor-pointer border border-border bg-surface px-2.5 hover:text-primary"
              >
                Zoom to coverage
              </button>
            )}
          </div>
          <LayerPanel
            enabled={layers}
            onToggle={toggleLayer}
            status={live.status}
            backdrop={backdrop}
            onBackdrop={setBackdrop}
          />
        </div>
        <p className="label pointer-events-none absolute bottom-3 left-3 max-w-[75%]">
          {live.ships.error
            ? `Live AIS unavailable: ${live.ships.error}`
            : `${(ships.length - estimatedCount).toLocaleString()} ships live${estimatedCount ? ` · ${estimatedCount.toLocaleString()} out of range, placed along lanes by ETA` : ""} · ${live.ships.coverage || "Baltic Sea"} · hover for names, click for details`}
        </p>
      </div>

      <aside className="flex min-h-0 flex-col overflow-y-auto">
        {feature && (
          <section className="border-b border-border p-4">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="label">{feature.kind}</h2>
              <button
                onClick={() => setFeature(null)}
                className="label cursor-pointer hover:text-primary"
              >
                Clear
              </button>
            </div>
            <p
              className={`ticker mb-2 text-base ${feature.alert ? "text-signal" : ""}`}
            >
              {feature.name}
            </p>
            <dl className="numeric-data text-[12px]">
              {(feature.facts ?? []).map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-border/60 py-1"
                >
                  <dt className="label shrink-0">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-1">
                <dt className="label">Lat, lng</dt>
                <dd className="text-right">
                  {feature.lat.toFixed(2)}, {feature.lng.toFixed(2)}
                </dd>
              </div>
            </dl>
            {feature.url && (
              <a
                href={feature.url}
                target="_blank"
                rel="noreferrer"
                className="label mt-2 inline-block underline hover:text-primary"
              >
                Source
              </a>
            )}
          </section>
        )}

        <section className="border-b border-border p-4">
          <h2 className="label mb-2">Vessel · live AIS</h2>
          {ship && projected ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <span className="ticker text-base">{ship.name}</span>
                <button
                  onClick={() => setSelected(null)}
                  className="label cursor-pointer hover:text-primary"
                >
                  Clear
                </button>
              </div>
              <dl className="numeric-data grid grid-cols-2 gap-x-4 text-[12px]">
                {(
                  [
                    [
                      "Type",
                      ship.shipType
                        ? `${CAT_LABEL[ship.category]} · AIS ${ship.shipType}`
                        : CAT_LABEL[ship.category],
                    ],
                    ["Status", NAV_STATUS[ship.navStat] ?? "Unknown"],
                    ["MMSI", ship.mmsi],
                    ["IMO", ship.imo || "n/a"],
                    [
                      "Destination",
                      shipRoute ? `${ship.destination} · ${shipRoute.port}` : ship.destination || "n/a",
                    ],
                    [
                      "ETA",
                      ship.eta ? `${new Date(ship.eta).toISOString().slice(5, 16).replace("T", " ")} UTC` : "n/a",
                    ],
                    [
                      "To port by lanes",
                      shipRoute ? `${Math.round(shipRoute.nm).toLocaleString()} NM` : "n/a",
                    ],
                    [
                      "Draught",
                      ship.draughtM ? `${ship.draughtM.toFixed(1)} m` : "n/a",
                    ],
                    ["Speed", `${ship.sog.toFixed(1)} KN`],
                    ["Course", `${ship.cog.toFixed(0).padStart(3, "0")}°`],
                    ship.estimated
                      ? [
                          "Last report",
                          `${ship.estimated.lastLat.toFixed(3)}, ${ship.estimated.lastLng.toFixed(3)} · ${ago(now - ship.estimated.lastSeen)}`,
                        ]
                      : [
                          "Last report",
                          `${ship.lat.toFixed(3)}, ${ship.lng.toFixed(3)} · ${ago(now - ship.time)}`,
                        ],
                    [
                      "Position",
                      ship.estimated
                        ? `Estimated along lanes ${ship.estimated.method === "eta" ? "by ETA" : "by last speed"}`
                        : "Live AIS",
                    ],
                    [
                      "Projected now",
                      `${projected[0].toFixed(3)}, ${projected[1].toFixed(3)}`,
                    ],
                    [
                      "Track this visit",
                      `${tracks.get(ship.mmsi)?.length ?? 0} reports`,
                    ],
                  ] as const
                ).map(([k, v]) => (
                  <div
                    key={k}
                    className="col-span-2 flex justify-between border-b border-border/60 py-1"
                  >
                    <dt className="label">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-[11px] text-secondary">
                Grey line: reports seen since you opened the page. White dashes:
                next {PROJECT_MIN} minutes on current course and speed. Grey dashes:
                the way to its destination port along the shipping lanes. Ships
                out of receiver range are placed along that way, timed by their
                ETA or last speed.
              </p>
            </div>
          ) : (
            <p className="text-sm text-secondary">
              Click a ship on the globe or pick one below.
            </p>
          )}
        </section>

        {live.headlines.length > 0 && (
          <section className="border-b border-border p-4">
            <h2 className="label mb-2">
              Headlines · geopolitics and labor · 72 h
            </h2>
            <ul className="flex max-h-72 flex-col overflow-y-auto text-[12px]">
              {live.headlines.slice(0, 40).map((h) => (
                <li key={h.url} className="border-b border-border/60 py-1.5">
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-primary"
                  >
                    {h.title}
                  </a>
                  <p className="numeric-data mt-0.5 text-[11px] text-secondary">
                    {h.layer === "labor" ? "LABOR" : "GEO"}
                    {h.region ? ` · ${h.region.toUpperCase()}` : ""} ·{" "}
                    {h.source} · {h.time.slice(5, 16).replace("T", " ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex min-h-64 flex-1 flex-col p-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SEARCH NAME, MMSI, IMO, DESTINATION"
            aria-label="Search vessels"
            className="numeric-data mb-2 h-9 border border-border bg-background px-3 text-xs uppercase text-primary outline-none placeholder:text-inactive focus:border-primary"
          />
          <ul className="numeric-data flex flex-col text-[12px]">
            {results.map((s) => (
              <li key={s.mmsi}>
                <button
                  onClick={() => selectShip(s)}
                  className={`flex w-full cursor-pointer items-center gap-2 border-b border-border/60 py-1.5 text-left hover:bg-elevated ${selected === s.mmsi ? "bg-elevated" : ""}`}
                >
                  <span
                    className="size-2 shrink-0"
                    style={{ background: CATS[CAT_RANK[s.category]].tone }}
                    aria-hidden
                  />
                  <span className="truncate">{s.name}</span>
                  <span className="ml-auto shrink-0 text-secondary">
                    {s.sog >= 0.5 ? `${s.sog.toFixed(1)} KN` : "STOPPED"}
                  </span>
                </button>
              </li>
            ))}
            {!ships.length && (
              <li className="py-2 text-secondary">
                {live.ships.error
                  ? "Live AIS is unavailable right now."
                  : "Loading live ships…"}
              </li>
            )}
          </ul>
        </section>
      </aside>
    </div>
  );
}
