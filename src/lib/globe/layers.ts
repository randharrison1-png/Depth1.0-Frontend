/**
 * The globe's live data layers: what each shows, which futures it informs, where its data
 * comes from and how often that source updates. Only layers with a free live feed are
 * listed; the others from Rand's list of 15 wait for a live source.
 */
import type { Glyph, LayerId } from "./types";

export type LayerMode =
  /** Fetched from a free live feed through /api/globe/[layer]. */
  | "live"
  /** NASA satellite image draped over the globe. */
  | "imagery";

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
};

export const LAYERS: LayerDef[] = [
  { id: "weather", n: 1, name: "Live weather", shows: "Storms and hurricanes, temperature, precipitation and frost at key crop and gas hubs", futures: "Natural gas, wheat, corn, coffee", mode: "live", glyph: "ring", tone: "#E8E8E8", source: "NASA EONET, NOAA NHC, Open-Meteo", cadence: "15 min", refreshMs: 15 * 60_000 },
  { id: "drought", n: 3, name: "Drought and soil moisture", shows: "Root-zone soil moisture from NASA SMAP satellite", futures: "Grains, coffee, livestock", mode: "imagery", glyph: "dot", tone: "#999999", source: "NASA GIBS · SMAP L4", cadence: "Daily" },
  { id: "geopolitics", n: 9, name: "Geopolitical events", shows: "Conflict, sanctions and trade news, placed on the countries it names", futures: "Oil, gold, grains", mode: "live", glyph: "cross", tone: "#E32B2B", source: "GDELT news index", cadence: "15 min", refreshMs: 15 * 60_000 },
  { id: "air", n: 10, name: "Air traffic", shows: "Aircraft in flight over the 25 busiest airspaces", futures: "Crude oil, jet fuel", mode: "live", glyph: "dot", tone: "#999999", source: "adsb.fi open data", cadence: "Live, every 3 min", refreshMs: 180_000 },
  { id: "economy", n: 12, name: "Economic indicators", shows: "Inflation, GDP growth and unemployment for major economies", futures: "Equity index, currency, bond futures", mode: "live", glyph: "square", tone: "#E8E8E8", source: "World Bank", cadence: "Yearly data, checked daily", refreshMs: 6 * 3600_000 },
  { id: "satellite", n: 13, name: "Satellite observations", shows: "Active wildfires (last 24 h) and earthquakes, over night lights or vegetation", futures: "Agriculture, energy, metals", mode: "live", glyph: "dot", tone: "#E32B2B", source: "NASA FIRMS, USGS, NASA GIBS", cadence: "30 min", refreshMs: 30 * 60_000 },
  { id: "labor", n: 14, name: "Labor disruptions", shows: "Strikes and shutdowns at mines, ports and refineries, placed on the countries the news names", futures: "Copper, oil, agricultural commodities", mode: "live", glyph: "cross", tone: "#E32B2B", source: "GDELT news index", cadence: "15 min", refreshMs: 15 * 60_000 },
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
