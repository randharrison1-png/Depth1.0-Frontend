/** Shared shapes for globe data layers. */

export type LayerId =
  | "ships"
  | "weather"
  | "agriculture"
  | "drought"
  | "energy"
  | "power"
  | "industry"
  | "mining"
  | "inventories"
  | "geopolitics"
  | "air"
  | "freight"
  | "economy"
  | "satellite"
  | "labor"
  | "exchanges";

/** Marker glyph drawn for a point. Shapes, not colors, tell layers apart (MATRIX is monochrome). */
export type Glyph = "square" | "ring" | "cross" | "diamond" | "triangle" | "dot";

export type GlobePoint = {
  id: string;
  layer: LayerId;
  lat: number;
  lng: number;
  name: string;
  /** Short category, shown in the inspector, such as "Refinery" or "Wildfire". */
  kind: string;
  /** 0..1, scales the marker. */
  weight?: number;
  /** Draws the marker in signal red. Use only for hazards and disruptions. */
  alert?: boolean;
  /** Key/value rows for the inspector panel. */
  facts?: [string, string][];
  url?: string;
};

export type GlobePath = {
  id: string;
  layer: LayerId;
  name: string;
  kind: string;
  /** [lat, lng] waypoints. */
  coords: [number, number][];
  alert?: boolean;
  facts?: [string, string][];
};

/** What a live layer endpoint returns. */
export type LayerPayload = {
  points: GlobePoint[];
  paths?: GlobePath[];
  /** Headlines for news-driven layers. */
  headlines?: { title: string; url: string; source: string; time: string; region?: string }[];
  /** ISO time of the newest observation. */
  updated: string;
  source: string;
  /** Set when the upstream feed failed and the layer shows reference data only. */
  error?: string;
};
