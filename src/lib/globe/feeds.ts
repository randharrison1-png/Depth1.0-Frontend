/**
 * Server-side fetchers for the globe's live layers. Every source here is free; Open Waters
 * (worldwide ships) takes an optional OPENWATERS_TOKEN. Each returns a LayerPayload and never throws: when a feed is
 * down, the layer returns no points and `error` is set.
 */
import { IMAGERY, type ImageryId } from "./layers";
import { countriesIn } from "./countries";
import { fetchOpenWaters } from "./openwaters";
import { rememberShips } from "./shipMemory";
import { ECONOMIES, GEO_QUERY, LABOR_QUERY, WEATHER_SITES } from "./sites";
import type { GlobePoint, LayerPayload } from "./types";

const UA = { "User-Agent": "depth1-dashboard/1.0", Accept: "application/json,*/*" };

async function getJson<T>(url: string, timeoutMs = 15000): Promise<T> {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
  return (await res.json()) as T;
}

const now = () => new Date().toISOString();
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

// --- Ships: Finland's Digitraffic AIS (Baltic Sea, keyless, near real time) -------

export type LiveShip = {
  mmsi: string;
  name: string;
  imo: string;
  /** From the AIS ship type code; "other" means the type has not been broadcast yet. */
  category: "tanker" | "cargo" | "other";
  shipType: number;
  lat: number;
  lng: number;
  sog: number;
  cog: number;
  heading: number;
  /** AIS navigational status: 0 under way, 1 at anchor, 5 moored, 15 undefined. */
  navStat: number;
  destination: string;
  draughtM: number | null;
  /** Epoch ms of the position report (or of the estimate, for estimated ships). */
  time: number;
  /** Broadcast ETA at the destination, epoch ms, when known. */
  eta?: number | null;
  /**
   * Set when the ship has left receiver coverage and its position is estimated along
   * the shipping lanes from its last report toward its destination port.
   */
  estimated?: { lastSeen: number; lastLat: number; lastLng: number; port: string; portLat: number; portLng: number; method: "eta" | "speed" };
};

type DtLocations = {
  features: { mmsi: number; geometry: { coordinates: [number, number] }; properties: { sog: number; cog: number; heading: number; navStat: number; timestampExternal: number } }[];
};
type DtVessel = { mmsi: number; name: string; imo: number; shipType: number; destination: string; draught: number };

type ShipPayload = { ships: LiveShip[]; updated: string; source: string; coverage: string; error?: string; memoryError?: string };

/**
 * Live ships: Open Waters for the world's main shipping areas, plus Digitraffic for the
 * Baltic with full ship details. The newest report for each ship wins.
 */
export async function fetchLiveShips(): Promise<ShipPayload> {
  const [world, baltic] = await Promise.allSettled([fetchOpenWaters(), fetchDigitraffic()]);
  const merged = new Map<string, LiveShip>();
  if (baltic.status === "fulfilled") for (const s of baltic.value.ships) merged.set(s.mmsi, s);
  if (world.status === "fulfilled") {
    for (const s of world.value.ships) {
      const b = merged.get(s.mmsi);
      if (!b) merged.set(s.mmsi, s);
      else if (s.time > b.time) merged.set(s.mmsi, { ...b, lat: s.lat, lng: s.lng, sog: s.sog, cog: s.cog, heading: s.heading, navStat: s.navStat, time: s.time });
    }
  }
  // Ships that left receiver range in the last day, from the Supabase memory if set.
  const memory = await rememberShips(merged);
  const ships = [...merged.values(), ...memory.extra];
  const newest = ships.reduce((m, s) => Math.max(m, s.time), 0);
  const errors = [world.status === "rejected" ? msg(world.reason) : "", baltic.status === "fulfilled" ? baltic.value.error ?? "" : msg(baltic.reason)].filter(Boolean);
  return {
    ships,
    updated: new Date(newest || Date.now()).toISOString(),
    source: "Open Waters AIS (openwaters.io; AISHub, aisstream and others) + Fintraffic Digitraffic (CC BY 4.0)",
    coverage: world.status === "fulfilled" ? "Main shipping areas worldwide, near shore" : "Baltic Sea and approaches",
    error: ships.length ? undefined : errors.join("; ") || undefined,
    ...(memory.error ? { memoryError: memory.error } : {}),
  };
}

async function fetchDigitraffic(): Promise<ShipPayload> {
  const source = "Fintraffic Digitraffic AIS (CC BY 4.0)";
  const coverage = "Baltic Sea and approaches";
  try {
    const since = Date.now() - 30 * 60_000;
    const [loc, meta] = await Promise.all([
      getJson<DtLocations>(`https://meri.digitraffic.fi/api/ais/v1/locations?from=${since}`),
      getJson<DtVessel[]>(`https://meri.digitraffic.fi/api/ais/v1/vessels`, 20000),
    ]);
    const byMmsi = new Map(meta.map((v) => [v.mmsi, v]));
    const ships: LiveShip[] = [];
    let newest = 0;
    for (const f of loc.features) {
      const v = byMmsi.get(f.mmsi);
      if (!v) continue;
      const t = v.shipType;
      // AIS ship types: 70-79 cargo, 80-89 tanker.
      const category = t >= 80 && t <= 89 ? "tanker" : t >= 70 && t <= 79 ? "cargo" : null;
      if (!category) continue;
      const [lng, lat] = f.geometry.coordinates;
      newest = Math.max(newest, f.properties.timestampExternal);
      ships.push({
        mmsi: String(f.mmsi),
        name: (v.name || `MMSI ${f.mmsi}`).trim(),
        imo: v.imo ? String(v.imo) : "",
        category,
        shipType: t,
        lat,
        lng,
        sog: f.properties.sog,
        cog: f.properties.cog,
        heading: f.properties.heading,
        navStat: f.properties.navStat,
        destination: (v.destination || "").trim(),
        draughtM: v.draught ? v.draught / 10 : null,
        time: f.properties.timestampExternal,
      });
    }
    return { ships, updated: new Date(newest || Date.now()).toISOString(), source, coverage };
  } catch (e) {
    return { ships: [], updated: now(), source, coverage, error: msg(e) };
  }
}

// --- 1. Weather: EONET storms/floods/volcanoes, NHC hurricanes, Open-Meteo sites ---

type Eonet = {
  events: {
    id: string;
    title: string;
    link: string;
    categories: { id: string; title: string }[];
    geometry: { date: string; type: string; coordinates: number[] | number[][][]; magnitudeValue?: number | null; magnitudeUnit?: string | null }[];
  }[];
};

function eonetPoints(data: Eonet, layer: GlobePoint["layer"], keep: (cat: string) => boolean): GlobePoint[] {
  const out: GlobePoint[] = [];
  for (const ev of data.events) {
    const cat = ev.categories[0];
    if (!cat || !keep(cat.id)) continue;
    const g = ev.geometry[ev.geometry.length - 1];
    if (!g) continue;
    let lat: number, lng: number;
    if (g.type === "Point") [lng, lat] = g.coordinates as number[];
    else {
      const ring = (g.coordinates as number[][][])[0];
      lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
      lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    }
    const facts: [string, string][] = [["Category", cat.title], ["Last update", g.date.slice(0, 16).replace("T", " ") + " UTC"]];
    if (g.magnitudeValue) facts.push(["Intensity", `${g.magnitudeValue} ${g.magnitudeUnit ?? ""}`.trim()]);
    out.push({ id: ev.id, layer, lat, lng, name: ev.title, kind: cat.title, weight: cat.id === "severeStorms" ? 1 : 0.6, alert: true, facts, url: ev.link });
  }
  return out;
}

type OpenMeteo = {
  current: { time: string; temperature_2m: number; precipitation: number; wind_speed_10m: number };
  daily: { temperature_2m_min: number[]; temperature_2m_max: number[]; precipitation_sum: number[] };
};

export async function fetchWeather(): Promise<LayerPayload> {
  const points: GlobePoint[] = [];
  const errors: string[] = [];
  const [eonet, nhc, meteo] = await Promise.allSettled([
    getJson<Eonet>("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=20&category=severeStorms,floods,volcanoes,drought,snow,dustHaze,tempExtremes"),
    getJson<{ activeStorms: { id: string; name: string; classification: string; intensity: string; pressure: string; latitudeNumeric: number; longitudeNumeric: number; movementDir: number; movementSpeed: number; lastUpdate: string }[] }>(
      "https://www.nhc.noaa.gov/CurrentStorms.json",
    ),
    getJson<OpenMeteo[]>(
      `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER_SITES.map((s) => s.lat).join(",")}&longitude=${WEATHER_SITES.map((s) => s.lng).join(",")}&current=temperature_2m,precipitation,wind_speed_10m&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&forecast_days=3&timezone=UTC`,
    ),
  ]);
  if (eonet.status === "fulfilled") points.push(...eonetPoints(eonet.value, "weather", () => true));
  else errors.push(msg(eonet.reason));
  if (nhc.status === "fulfilled") {
    for (const s of nhc.value.activeStorms) {
      if (points.some((p) => p.kind === "Severe Storms" && p.name.toUpperCase().includes(s.name.toUpperCase()))) continue;
      points.push({
        id: `nhc-${s.id}`,
        layer: "weather",
        lat: s.latitudeNumeric,
        lng: s.longitudeNumeric,
        name: `${s.classification} ${s.name}`,
        kind: "Tropical cyclone",
        weight: 1,
        alert: true,
        facts: [["Wind", `${s.intensity} kt`], ["Pressure", `${s.pressure} mb`], ["Moving", `${s.movementDir}° at ${s.movementSpeed} kt`]],
      });
    }
  } else errors.push(msg(nhc.reason));
  if (meteo.status === "fulfilled") {
    meteo.value.forEach((m, i) => {
      const site = WEATHER_SITES[i];
      if (!site || !m?.current) return;
      const min3 = Math.min(...m.daily.temperature_2m_min);
      const max3 = Math.max(...m.daily.temperature_2m_max);
      const rain3 = m.daily.precipitation_sum.reduce((a, b) => a + b, 0);
      const frost = min3 <= 0;
      const heat = max3 >= 35;
      const flags = [frost && "FROST", heat && "HEAT", rain3 >= 50 && "HEAVY RAIN"].filter(Boolean).join(" · ");
      // Frost only matters for crops in season; flag it red where the site is a crop or coffee region in the southern or tropical belt.
      const cropFrost = frost && site.lat < 25 && site.lat > -40;
      points.push({
        id: `wx-${i}`,
        layer: "weather",
        lat: site.lat,
        lng: site.lng,
        name: site.name,
        kind: flags ? `Weather · ${flags}` : "Weather station",
        weight: 0.35,
        alert: cropFrost || heat || rain3 >= 80,
        facts: [
          ["Watch for", site.why],
          ["Now", `${m.current.temperature_2m.toFixed(1)} °C`],
          ["Wind", `${m.current.wind_speed_10m.toFixed(0)} km/h`],
          ["3-day low / high", `${min3.toFixed(0)} / ${max3.toFixed(0)} °C`],
          ["3-day rain", `${rain3.toFixed(0)} mm`],
        ],
      });
    });
  } else errors.push(msg(meteo.reason));
  return { points, updated: now(), source: "NASA EONET, NOAA NHC, Open-Meteo", error: errors.length ? errors.join("; ") : undefined };
}

// --- 13. Satellite: NASA FIRMS active fires + USGS earthquakes --------------------

export async function fetchSatellite(): Promise<LayerPayload> {
  const points: GlobePoint[] = [];
  const errors: string[] = [];
  const [fires, quakes] = await Promise.allSettled([
    fetch("https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv", { headers: UA, signal: AbortSignal.timeout(25000), cache: "no-store" }).then(
      async (r) => {
        if (!r.ok) throw new Error(`FIRMS ${r.status}`);
        return r.text();
      },
    ),
    getJson<{ features: { id: string; properties: { mag: number; place: string; time: number; url: string; tsunami: number; alert: string | null }; geometry: { coordinates: [number, number, number] } }[] }>(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",
    ),
  ]);
  if (fires.status === "fulfilled") {
    // ~50k detections a day. Keep the strongest, merged onto a 0.25° grid.
    const lines = fires.value.split("\n");
    const cells = new Map<string, { lat: number; lng: number; frp: number; n: number; date: string }>();
    for (let i = 1; i < lines.length; i++) {
      const c = lines[i].split(",");
      if (c.length < 13 || c[8] === "low") continue;
      const lat = Number(c[0]);
      const lng = Number(c[1]);
      const frp = Number(c[11]);
      const key = `${Math.round(lat * 4)},${Math.round(lng * 4)}`;
      const cell = cells.get(key);
      if (cell) {
        cell.frp += frp;
        cell.n++;
      } else cells.set(key, { lat, lng, frp, n: 1, date: `${c[5]} ${c[6].slice(0, 2)}:${c[6].slice(2)}` });
    }
    const top = [...cells.values()].sort((a, b) => b.frp - a.frp).slice(0, 2500);
    const maxFrp = top[0]?.frp || 1;
    top.forEach((f, i) =>
      points.push({
        id: `fire-${i}`,
        layer: "satellite",
        lat: f.lat,
        lng: f.lng,
        name: "Active fire",
        kind: "Wildfire / thermal anomaly",
        weight: Math.min(1, 0.25 + Math.sqrt(f.frp / maxFrp)),
        alert: true,
        facts: [["Detections", String(f.n)], ["Fire power", `${f.frp.toFixed(0)} MW`], ["First seen", `${f.date} UTC`], ["Note", "Includes gas flares and industrial heat"]],
      }),
    );
  } else errors.push(msg(fires.reason));
  if (quakes.status === "fulfilled") {
    for (const q of quakes.value.features) {
      const p = q.properties;
      points.push({
        id: `eq-${q.id}`,
        layer: "satellite",
        lat: q.geometry.coordinates[1],
        lng: q.geometry.coordinates[0],
        name: `M${p.mag.toFixed(1)} earthquake`,
        kind: "Earthquake",
        weight: Math.min(1, (p.mag - 4) / 3),
        alert: p.mag >= 6 || Boolean(p.alert),
        facts: [["Where", p.place], ["Time", new Date(p.time).toISOString().slice(0, 16).replace("T", " ") + " UTC"], ["Depth", `${q.geometry.coordinates[2].toFixed(0)} km`], ["Tsunami", p.tsunami ? "Possible" : "No"]],
        url: p.url,
      });
    }
  } else errors.push(msg(quakes.reason));
  return { points, updated: now(), source: "NASA FIRMS (VIIRS NOAA-20, 24 h), USGS (M4.5+, 24 h)", error: errors.length ? errors.join("; ") : undefined };
}

// --- 12. Economy: World Bank latest values ----------------------------------------

const WB = [
  ["FP.CPI.TOTL.ZG", "Inflation"],
  ["NY.GDP.MKTP.KD.ZG", "GDP growth"],
  ["SL.UEM.TOTL.ZS", "Unemployment"],
] as const;

export async function fetchEconomy(): Promise<LayerPayload> {
  const wanted = new Set(ECONOMIES.map((e) => e.iso3));
  const values = new Map<string, Record<string, { v: number; year: string }>>();
  const errors: string[] = [];
  const results = await Promise.allSettled(
    // The all-countries query is much faster than a list of country codes.
    WB.map(([ind]) =>
      getJson<[unknown, { countryiso3code: string; date: string; value: number | null }[] | null]>(`https://api.worldbank.org/v2/country/all/indicator/${ind}?format=json&mrnev=1&per_page=400`, 25000),
    ),
  );
  results.forEach((r, i) => {
    if (r.status !== "fulfilled") return void errors.push(msg(r.reason));
    for (const row of r.value[1] ?? []) {
      if (row.value == null || !wanted.has(row.countryiso3code)) continue;
      const rec = values.get(row.countryiso3code) ?? {};
      rec[WB[i][1]] = { v: row.value, year: row.date };
      values.set(row.countryiso3code, rec);
    }
  });
  const points: GlobePoint[] = ECONOMIES.map((e) => {
    const rec = values.get(e.iso3) ?? {};
    const fmt = (k: string) => (rec[k] ? `${rec[k].v.toFixed(1)}% (${rec[k].year})` : "n/a");
    const infl = rec["Inflation"]?.v;
    const gdp = rec["GDP growth"]?.v;
    return {
      id: `econ-${e.iso3}`,
      layer: "economy",
      lat: e.lat,
      lng: e.lng,
      name: e.name,
      kind: "Economy",
      weight: e.weight,
      alert: (infl !== undefined && infl > 6) || (gdp !== undefined && gdp < 0),
      facts: [["Inflation", fmt("Inflation")], ["GDP growth", fmt("GDP growth")], ["Unemployment", fmt("Unemployment")]],
    };
  });
  return { points, updated: now(), source: "World Bank Open Data (annual)", error: errors.length ? errors.join("; ") : undefined };
}

// --- 9 and 14. News-driven layers: GDELT ------------------------------------------

type Gdelt = { articles?: { url: string; title: string; seendate: string; domain: string; sourcecountry: string }[] };

async function gdelt(query: string, retry = true): Promise<{ title: string; url: string; source: string; time: string }[]> {
  const q = encodeURIComponent(`${query} sourcelang:english`);
  const res = await fetch(`https://api.gdeltproject.org/api/v2/doc/doc?query=${q}&mode=artlist&format=json&maxrecords=75&timespan=72h&sort=datedesc`, {
    headers: UA,
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  // GDELT allows one request every 5 seconds per IP; wait once and retry.
  if (res.status === 429 && retry) {
    await new Promise((r) => setTimeout(r, 6000));
    return gdelt(query, false);
  }
  if (!res.ok) throw new Error(`GDELT ${res.status}${res.status === 429 ? " (rate limited, retry in a minute)" : ""}`);
  const text = await res.text();
  const data = (text.trim().startsWith("{") ? JSON.parse(text) : {}) as Gdelt;
  const seen = new Set<string>();
  return (data.articles ?? [])
    .filter((a) => {
      const k = a.title.toLowerCase().slice(0, 60);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((a) => ({
      title: a.title,
      url: a.url,
      source: a.domain,
      time: `${a.seendate.slice(0, 4)}-${a.seendate.slice(4, 6)}-${a.seendate.slice(6, 8)}T${a.seendate.slice(9, 11)}:${a.seendate.slice(11, 13)}:00Z`,
    }));
}

/** Turns headlines into one point per country they name, sized by headline count. */
function newsLayer(layer: "geopolitics" | "labor", headlines: Awaited<ReturnType<typeof gdelt>>, kind: string): LayerPayload {
  const byCountry = new Map<string, { lat: number; lng: number; titles: string[]; urls: string[] }>();
  const tagged = headlines.map((h) => {
    const places = countriesIn(h.title);
    for (const p of places) {
      const e = byCountry.get(p.country) ?? { lat: p.lat, lng: p.lng, titles: [], urls: [] };
      e.titles.push(h.title);
      e.urls.push(h.url);
      byCountry.set(p.country, e);
    }
    return { ...h, region: places.map((p) => p.country).join(", ") || undefined };
  });
  const max = Math.max(1, ...[...byCountry.values()].map((e) => e.titles.length));
  const points: GlobePoint[] = [...byCountry.entries()].map(([country, e]) => ({
    id: `${layer}-${country}`,
    layer,
    lat: e.lat,
    lng: e.lng,
    name: country,
    kind,
    weight: 0.3 + 0.7 * (e.titles.length / max),
    alert: true,
    facts: [["Headlines, 72 h", String(e.titles.length)] as [string, string], ...e.titles.slice(0, 3).map((t, i) => [`Latest ${i + 1}`, t] as [string, string])],
    url: e.urls[0],
  }));
  return { points, headlines: tagged, updated: now(), source: "GDELT 2.0 news index, placed by the country each headline names" };
}

export async function fetchGeopolitics(): Promise<LayerPayload> {
  try {
    return newsLayer("geopolitics", await gdelt(GEO_QUERY), "Geopolitical news");
  } catch (e) {
    return { points: [], headlines: [], updated: now(), source: "GDELT 2.0 news index", error: msg(e) };
  }
}

export async function fetchLabor(): Promise<LayerPayload> {
  try {
    return newsLayer("labor", await gdelt(LABOR_QUERY), "Strike or shutdown news");
  } catch (e) {
    return { points: [], headlines: [], updated: now(), source: "GDELT 2.0 news index", error: msg(e) };
  }
}

// --- Imagery: NASA GIBS WMS snapshots -----------------------------------------------

export function imageryUrl(id: ImageryId, width = 2048) {
  const def = IMAGERY[id];
  const params = new URLSearchParams({
    SERVICE: "WMS",
    REQUEST: "GetMap",
    VERSION: "1.1.1",
    LAYERS: def.layer,
    STYLES: "",
    SRS: "EPSG:4326",
    BBOX: "-180,-90,180,90",
    WIDTH: String(width),
    HEIGHT: String(width / 2),
    FORMAT: def.format,
    TRANSPARENT: "TRUE",
  });
  if (def.daysBack !== null) params.set("TIME", new Date(Date.now() - def.daysBack * 86_400_000).toISOString().slice(0, 10));
  return `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?${params}`;
}

// --- 10. Air traffic: adsb.fi open data (keyless, 1 request per second) ----------------

/** Circles of 250 NM around the busiest airspaces. adsb.fi has no global endpoint. */
const AIR_REGIONS: [number, number][] = [
  [40.5, -74], [33.5, -84.5], [41.9, -88], [31, -97], [34, -118], [46, -121], [45.5, -73.5], [20, -100],
  [51.5, -1], [50, 8.5], [45.5, 3], [40.4, -4], [43, 12], [52, 19.5], [41, 29], [55.7, 12.5],
  [25, 54], [22, 77], [2.5, 103], [22.5, 113.5], [31.2, 121.5], [35.5, 138], [37.5, 127], [-33.9, 151], [-23.5, -46.5],
];

type AdsbFi = { aircraft?: { hex: string; flight?: string; r?: string; t?: string; desc?: string; ownOp?: string; alt_baro?: number | "ground"; gs?: number; track?: number; lat?: number; lon?: number }[] };

export async function fetchAir(): Promise<LayerPayload> {
  const seen = new Map<string, GlobePoint>();
  let failures = 0;
  let lastError = "";
  for (const [lat, lon] of AIR_REGIONS) {
    try {
      const d = await getJson<AdsbFi>(`https://opendata.adsb.fi/api/v2/lat/${lat}/lon/${lon}/dist/250`, 8000);
      for (const a of d.aircraft ?? []) {
        if (a.lat == null || a.lon == null || a.alt_baro === "ground" || seen.has(a.hex)) continue;
        const alt = typeof a.alt_baro === "number" ? a.alt_baro : 0;
        seen.set(a.hex, {
          id: `air-${a.hex}`,
          layer: "air",
          lat: a.lat,
          lng: a.lon,
          name: (a.flight ?? "").trim() || (a.r ?? a.hex).toUpperCase(),
          kind: "Aircraft",
          weight: 0.15,
          heading: a.track ?? 0,
          facts: [
            ["Aircraft", a.desc ?? a.t ?? "n/a"],
            ["Registration", a.r ?? "n/a"],
            ["Operator", a.ownOp ?? "n/a"],
            ["Altitude", `${alt.toLocaleString()} ft`],
            ["Speed", `${Math.round(a.gs ?? 0)} kn`],
            ["Track", `${Math.round(a.track ?? 0)}°`],
          ],
        });
      }
    } catch (e) {
      failures++;
      lastError = msg(e);
    }
    // Stay under adsb.fi's limit of one request per second.
    await new Promise((r) => setTimeout(r, 1100));
  }
  const points = [...seen.values()];
  return {
    points,
    updated: now(),
    source: `adsb.fi open data (${AIR_REGIONS.length} busiest airspaces, 250 NM each)`,
    error: failures ? `${failures} of ${AIR_REGIONS.length} regions failed: ${lastError}` : undefined,
  };
}
