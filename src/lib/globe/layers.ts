/**
 * The globe's data layers: what each shows, which futures it informs, where its data
 * comes from and how often that source updates. Order follows Rand's list.
 */
import type { Glyph, LayerId } from "./types";

export type LayerMode =
  /** Fetched from a free live feed through /api/globe/[layer]. */
  | "live"
  /** NASA satellite image draped over the globe. */
  | "imagery"
  /** Curated reference map in src/lib/globe/reference.ts; no free live feed exists. */
  | "reference";

export type LayerDef = {
  id: LayerId;
  n: number;
  name: string;
  shows: string;
  futures: string;
  mode: LayerMode;
  glyph: Glyph;
  /** Gray level for normal markers. Alerts are always signal red. */
  tone: string;
  source: string;
  cadence: string;
  /** Milliseconds between refreshes for live layers. */
  refreshMs?: number;
  /** Extra live data on top of a reference map. */
  liveExtra?: string;
};

export const LAYERS: LayerDef[] = [
  { id: "weather", n: 1, name: "Live weather", shows: "Storms and hurricanes, temperature, precipitation and frost at key crop and gas hubs", futures: "Natural gas, wheat, corn, coffee", mode: "live", glyph: "ring", tone: "#E8E8E8", source: "NASA EONET, NOAA NHC, Open-Meteo", cadence: "15 min", refreshMs: 15 * 60_000 },
  { id: "agriculture", n: 2, name: "Agricultural production", shows: "Main growing regions with crop, season and share of world output", futures: "Corn, soybeans, wheat, cotton", mode: "reference", glyph: "square", tone: "#999999", source: "USDA FAS production data (curated)", cadence: "Static, crop calendar", liveExtra: "Vegetation health image under Satellite" },
  { id: "drought", n: 3, name: "Drought and soil moisture", shows: "Root-zone soil moisture from NASA SMAP satellite", futures: "Grains, coffee, livestock", mode: "imagery", glyph: "dot", tone: "#999999", source: "NASA GIBS · SMAP L4", cadence: "Daily" },
  { id: "energy", n: 4, name: "Oil and gas infrastructure", shows: "Major oil fields, refineries, LNG terminals and pipelines", futures: "WTI, Brent, natural gas", mode: "reference", glyph: "diamond", tone: "#E8E8E8", source: "Public company and government data (curated)", cadence: "Static" },
  { id: "power", n: 5, name: "Electricity markets", shows: "Major power markets and gas price hubs (pair with Live weather for demand)", futures: "Natural gas, electricity", mode: "reference", glyph: "triangle", tone: "#C8C8C8", source: "ISO/RTO and exchange hubs (curated)", cadence: "Static"},
  { id: "industry", n: 6, name: "Industrial activity", shows: "Largest steel mills, aluminum and copper smelters", futures: "Copper, aluminum, iron ore", mode: "reference", glyph: "square", tone: "#C8C8C8", source: "worldsteel, company reports (curated)", cadence: "Static" },
  { id: "mining", n: 7, name: "Mining operations", shows: "Largest copper, gold, silver and iron ore mines", futures: "Gold, silver, copper", mode: "reference", glyph: "triangle", tone: "#E8E8E8", source: "USGS, company reports (curated)", cadence: "Static" },
  { id: "inventories", n: 8, name: "Commodity inventories", shows: "Delivery and storage hubs behind the weekly inventory reports", futures: "Oil, natural gas, metals", mode: "reference", glyph: "square", tone: "#E8E8E8", source: "EIA, LME, COMEX hubs (curated)", cadence: "Static map; reports are weekly" },
  { id: "geopolitics", n: 9, name: "Geopolitical events", shows: "Conflict and sanctions hotspots, with the latest headlines", futures: "Oil, gold, grains", mode: "live", glyph: "cross", tone: "#E32B2B", source: "GDELT news index + curated hotspots", cadence: "15 min", refreshMs: 15 * 60_000 },
  { id: "air", n: 10, name: "Air traffic", shows: "Aircraft in flight over the 25 busiest airspaces", futures: "Crude oil, jet fuel", mode: "live", glyph: "dot", tone: "#999999", source: "adsb.fi open data", cadence: "Live, every 3 min", refreshMs: 180_000 },
  { id: "freight", n: 11, name: "Rail and trucking", shows: "Main rail freight corridors and inland terminals", futures: "Grains, metals, energy", mode: "reference", glyph: "dot", tone: "#999999", source: "Railroad and government network maps (curated)", cadence: "Static" },
  { id: "economy", n: 12, name: "Economic indicators", shows: "Inflation, GDP growth and unemployment for major economies", futures: "Equity index, currency, bond futures", mode: "live", glyph: "square", tone: "#E8E8E8", source: "World Bank", cadence: "Yearly data, checked daily", refreshMs: 6 * 3600_000 },
  { id: "satellite", n: 13, name: "Satellite observations", shows: "Active wildfires (last 24 h) and earthquakes, over night lights or vegetation", futures: "Agriculture, energy, metals", mode: "live", glyph: "dot", tone: "#E32B2B", source: "NASA FIRMS, USGS, NASA GIBS", cadence: "30 min", refreshMs: 30 * 60_000 },
  { id: "labor", n: 14, name: "Labor disruptions", shows: "Strikes and shutdowns at mines, ports and refineries, from the news", futures: "Copper, oil, agricultural commodities", mode: "live", glyph: "cross", tone: "#E32B2B", source: "GDELT news index", cadence: "15 min", refreshMs: 15 * 60_000 },
  { id: "exchanges", n: 15, name: "Market activity", shows: "Futures and stock exchanges, open or closed right now", futures: "All major futures", mode: "reference", glyph: "diamond", tone: "#F5F5F5", source: "Exchange trading hours (curated)", cadence: "Session state every minute", liveExtra: "Open/closed state" },
];

export const LAYER_BY_ID = Object.fromEntries(LAYERS.map((l) => [l.id, l])) as Record<LayerId, LayerDef>;

/** NASA GIBS layers that can be draped over the globe. */
export const IMAGERY = {
  soil: { layer: "SMAP_L4_Analyzed_Root_Zone_Soil_Moisture", label: "Soil moisture", format: "image/png", daysBack: 4 },
  lights: { layer: "VIIRS_Black_Marble", label: "Night lights", format: "image/png", daysBack: null },
  ndvi: { layer: "MODIS_Terra_NDVI_8Day", label: "Vegetation (NDVI)", format: "image/png", daysBack: 16 },
  rain: { layer: "IMERG_Precipitation_Rate", label: "Precipitation", format: "image/png", daysBack: 1 },
} as const;
export type ImageryId = keyof typeof IMAGERY;
