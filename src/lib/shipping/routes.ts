/**
 * Major seaborne trade lanes as waypoint lists ([lat, lng]), plus the chokepoints the
 * dashboard monitors. Waypoints are approximate and only used for the sample fleet;
 * live AIS positions replace them once the relay is connected.
 */
import type { VesselType } from "../data/types";

export type LatLng = [lat: number, lng: number];

export type Lane = {
  id: string;
  from: string;
  to: string;
  types: VesselType[];
  /** Relative number of ships on this lane. */
  weight: number;
  path: LatLng[];
};

// Shared legs
const GULF_TO_ARABIAN_SEA: LatLng[] = [[26.6, 50.4], [26.6, 52.8], [26.4, 56.4], [24.8, 58.6], [21.5, 61]];
const ARABIAN_SEA_TO_SINGAPORE: LatLng[] = [[14, 66], [6, 78], [5.5, 81], [6, 92], [5.8, 97.5], [2.5, 101.2], [1.2, 104]];
const SINGAPORE_TO_EAST_ASIA: LatLng[] = [[4, 106.5], [10, 111], [18, 115.5], [22, 118.5]];
const ARABIAN_SEA_TO_SUEZ: LatLng[] = [[15, 55], [12.6, 47.5], [12.6, 43.4], [15.5, 41.5], [20, 38.5], [27, 34.4], [29.8, 32.6], [31.4, 32.3]];
const SUEZ_TO_GIBRALTAR: LatLng[] = [[33.5, 27], [35.6, 18], [37.4, 11.2], [37.4, 4], [36, -5.6]];
const GIBRALTAR_TO_ROTTERDAM: LatLng[] = [[36.6, -9.6], [43.6, -10], [48.4, -6], [50.1, -1], [51.1, 1.6], [51.95, 3.9]];
const ROTTERDAM_TO_ATLANTIC: LatLng[] = [[51.95, 3.9], [51.1, 1.6], [50.1, -1], [49.2, -6], [47, -20]];
const CAPE: LatLng[] = [[-35.3, 20]];
const US_GULF_TO_FLORIDA: LatLng[] = [[29.3, -94.7], [26, -90], [24, -84], [24.3, -81], [27, -79.8], [32, -77]];
const PANAMA: LatLng[] = [[9.4, -79.9], [8.9, -79.5], [7.2, -79.8]];

export const LANES: Lane[] = [
  { id: "ag-china", from: "Ras Tanura", to: "Ningbo", types: ["crude"], weight: 14, path: [...GULF_TO_ARABIAN_SEA, ...ARABIAN_SEA_TO_SINGAPORE, ...SINGAPORE_TO_EAST_ASIA, [24, 119.6], [29.9, 122.3]] },
  { id: "ag-japan", from: "Ras Tanura", to: "Chiba", types: ["crude", "product"], weight: 6, path: [...GULF_TO_ARABIAN_SEA, ...ARABIAN_SEA_TO_SINGAPORE, ...SINGAPORE_TO_EAST_ASIA, [21, 121.5], [28, 129], [33, 136], [35.2, 139.9]] },
  { id: "ag-india", from: "Ras Tanura", to: "Jamnagar", types: ["crude", "product"], weight: 6, path: [...GULF_TO_ARABIAN_SEA, [22.3, 68.9]] },
  { id: "ag-europe", from: "Ras Tanura", to: "Rotterdam", types: ["crude", "product"], weight: 6, path: [...GULF_TO_ARABIAN_SEA, ...ARABIAN_SEA_TO_SUEZ, ...SUEZ_TO_GIBRALTAR, ...GIBRALTAR_TO_ROTTERDAM] },
  { id: "ag-usgulf", from: "Ras Tanura", to: "Houston", types: ["crude"], weight: 4, path: [...GULF_TO_ARABIAN_SEA, [10, 60], [-5, 56], [-20, 58], [-32, 38], ...CAPE, [-28, 8], [-10, -10], [5, -30], [14, -55], [16.5, -62], [17, -70], [19, -80], [21.6, -85.8], [26, -90], [29.3, -94.7]] },
  { id: "qatar-lng", from: "Ras Laffan", to: "Tokyo", types: ["lng"], weight: 7, path: [[25.9, 51.6], [26.6, 52.8], ...GULF_TO_ARABIAN_SEA.slice(2), ...ARABIAN_SEA_TO_SINGAPORE, ...SINGAPORE_TO_EAST_ASIA, [21, 121.5], [28, 129], [33, 136], [35.2, 139.9]] },
  { id: "usgulf-europe", from: "Houston", to: "Rotterdam", types: ["crude", "product", "lng"], weight: 9, path: [...US_GULF_TO_FLORIDA, [38, -60], [45, -35], ...ROTTERDAM_TO_ATLANTIC.slice().reverse()] },
  { id: "usgulf-asia-lpg", from: "Houston", to: "Yokohama", types: ["lpg", "lng"], weight: 5, path: [[29.3, -94.7], [26, -90], [21.6, -85.8], [15, -80.5], ...PANAMA, [15, -105], [28, -140], [35, 175], [35, 141]] },
  { id: "waf-europe", from: "Bonny", to: "Rotterdam", types: ["crude"], weight: 5, path: [[4.2, 7], [2, 3], [4, -10], [15, -19], [28, -16], [36.6, -9.6], ...GIBRALTAR_TO_ROTTERDAM.slice(1)] },
  { id: "waf-asia", from: "Bonny", to: "Qingdao", types: ["crude"], weight: 5, path: [[4.2, 7], [-10, 6], [-30, 14], ...CAPE, [-36, 35], [-25, 75], [-6, 96], [-6.2, 105.6], [-2, 107], [1.5, 105.5], ...SINGAPORE_TO_EAST_ASIA, [24, 119.6], [31, 123.5], [36, 120.8]] },
  { id: "baltic-india", from: "Primorsk", to: "Sikka", types: ["crude", "product"], weight: 5, path: [[60.3, 28.6], [59.6, 23], [57, 19.5], [55.2, 14.5], [55.6, 12.7], [57.8, 10.8], [57.2, 6], [53.2, 3], [51.1, 1.6], [50.1, -1], [48.4, -6], [43.6, -10], [36.6, -9.6], [36, -5.6], [37.4, 4], [37.4, 11.2], [35.6, 18], [33.5, 27], [31.4, 32.3], [29.8, 32.6], [27, 34.4], [20, 38.5], [15.5, 41.5], [12.6, 43.4], [12.6, 47.5], [15, 55], [20.5, 65], [22.4, 69.5]] },
  { id: "blacksea-med", from: "Novorossiysk", to: "Trieste", types: ["crude", "product"], weight: 4, path: [[44.7, 37.8], [43.2, 33], [41.3, 29.1], [40.8, 28.4], [40.1, 26.3], [38.5, 25], [36.2, 23], [37.6, 18.5], [40, 18.6], [43.5, 14.5], [45.6, 13.7]] },
  { id: "asia-europe-box", from: "Shanghai", to: "Rotterdam", types: ["container"], weight: 12, path: [[31, 122.5], [24, 119.6], [22, 118.5], [18, 115.5], [10, 111], [4, 106.5], [1.2, 104], [2.5, 101.2], [5.8, 97.5], [6, 92], [5.5, 81], [6, 78], [12.6, 50], [12.6, 43.4], [15.5, 41.5], [20, 38.5], [27, 34.4], [29.8, 32.6], [31.4, 32.3], ...SUEZ_TO_GIBRALTAR, ...GIBRALTAR_TO_ROTTERDAM] },
  { id: "transpacific-box", from: "Shanghai", to: "Los Angeles", types: ["container"], weight: 12, path: [[31, 122.5], [32.5, 128], [35, 141.5], [42, 165], [42, -160], [36, -130], [33.7, -118.3]] },
  { id: "transatlantic-box", from: "Rotterdam", to: "New York", types: ["container"], weight: 7, path: [...ROTTERDAM_TO_ATLANTIC, [44, -45], [40.3, -70], [40.5, -73.9]] },
  { id: "asia-panama-box", from: "Busan", to: "Savannah", types: ["container"], weight: 5, path: [[35, 129.1], [33, 135], [30, 160], [20, -130], [12, -100], ...PANAMA.slice().reverse(), [12, -78], [18, -75], [22, -74], [26, -77.5], [32, -80.8]] },
  { id: "brazil-china-ore", from: "Tubarao", to: "Qingdao", types: ["bulk"], weight: 9, path: [[-20.3, -40.2], [-28, -30], [-36, 0], ...CAPE, [-36, 40], [-30, 80], [-15, 110], [-8.8, 115.7], [-3, 118.3], [1, 119.5], [5.5, 125.5], [15, 127], [28, 125], [36, 120.8]] },
  { id: "australia-china-ore", from: "Port Hedland", to: "Qingdao", types: ["bulk"], weight: 10, path: [[-20.3, 118.6], [-13, 121], [-8.6, 125.3], [-4, 126.5], [3, 128.5], [15, 129], [28, 125], [36, 120.8]] },
  { id: "us-gulf-grain", from: "New Orleans", to: "Rotterdam", types: ["bulk"], weight: 4, path: [[29, -89.4], [26, -88], ...US_GULF_TO_FLORIDA.slice(2), [38, -60], [45, -35], ...ROTTERDAM_TO_ATLANTIC.slice().reverse()] },
];

export type Chokepoint = { id: string; name: string; lat: number; lng: number; radiusKm: number };

export const CHOKEPOINTS: Chokepoint[] = [
  { id: "hormuz", name: "Strait of Hormuz", lat: 26.4, lng: 56.4, radiusKm: 260 },
  { id: "bab", name: "Bab el-Mandeb", lat: 12.6, lng: 43.4, radiusKm: 260 },
  { id: "suez", name: "Suez Canal", lat: 30.4, lng: 32.4, radiusKm: 260 },
  { id: "malacca", name: "Strait of Malacca", lat: 2.5, lng: 101.2, radiusKm: 300 },
  { id: "panama", name: "Panama Canal", lat: 9.1, lng: -79.7, radiusKm: 260 },
  { id: "bosphorus", name: "Bosphorus", lat: 41.1, lng: 29.05, radiusKm: 220 },
  { id: "gibraltar", name: "Strait of Gibraltar", lat: 36, lng: -5.6, radiusKm: 220 },
  { id: "cape", name: "Cape of Good Hope", lat: -35.3, lng: 20, radiusKm: 450 },
];

export const TYPE_LABELS: Record<VesselType, string> = {
  crude: "Crude tanker",
  product: "Product tanker",
  lng: "LNG carrier",
  lpg: "LPG carrier",
  container: "Container",
  bulk: "Dry bulk",
};

/** Grayscale by importance: oil tankers brightest (spec: monochrome, no extra hues). */
export const TYPE_COLORS: Record<VesselType, string> = {
  crude: "#F5F5F5",
  product: "#C8C8C8",
  lng: "#A0A0A0",
  lpg: "#A0A0A0",
  container: "#7A7A7A",
  bulk: "#666666",
};

export const SIZE_CLASSES: Record<VesselType, [string, number][]> = {
  crude: [["VLCC", 300_000], ["Suezmax", 155_000], ["Aframax", 110_000]],
  product: [["LR2", 110_000], ["LR1", 75_000], ["MR", 50_000]],
  lng: [["Q-Flex", 105_000], ["Conventional", 90_000]],
  lpg: [["VLGC", 55_000], ["MGC", 35_000]],
  container: [["ULCV", 200_000], ["Neo-Panamax", 120_000], ["Feeder", 25_000]],
  bulk: [["Capesize", 180_000], ["Panamax", 80_000], ["Supramax", 58_000]],
};
