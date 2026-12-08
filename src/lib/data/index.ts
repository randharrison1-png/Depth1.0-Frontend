/**
 * Data access for server components.
 *
 * Every getter asks the Depth1.0 backend when DEPTH_API_URL is set, and falls back
 * to sample data otherwise. Endpoint paths and response shapes are documented in
 * docs/BACKEND-API.md and typed in ./types.ts.
 */
import { cacheLife } from "next/cache";
import * as mock from "./mock";
import type { AlertEvent, AlertRule, Candle, FundSnapshot, HeatmapStock, Investor, Quote, Strategy, StrategyDetail, WorldMarket } from "./types";

export type { AlertEvent, AlertRule, Candle, FundSnapshot, HeatmapStock, Investor, Quote, Strategy, StrategyDetail, WorldMarket } from "./types";

const API = process.env.DEPTH_API_URL;
const API_KEY = process.env.DEPTH_API_KEY;

export const usingSampleData = !API;

async function fromBackend<T>(path: string, fallback: () => T): Promise<T> {
  if (!API) return fallback();
  try {
    const res = await fetch(`${API}${path}`, {
      headers: API_KEY ? { Authorization: `Bearer ${API_KEY}` } : undefined,
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[data] ${path} failed, using sample data:`, err);
    return fallback();
  }
}

export async function getIndices(): Promise<(Quote & { index: string })[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/market/indices", mock.mockIndices);
}

export async function getWatchlist(): Promise<Quote[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/market/watchlist", mock.mockWatchlist);
}

export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend(`/market/quotes?symbols=${symbols.join(",")}`, () => mock.mockQuotes(symbols));
}

export async function getHeatmap(): Promise<HeatmapStock[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/market/heatmap", mock.mockHeatmap);
}

export async function getWorldMarkets(): Promise<WorldMarket[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/market/world", mock.mockWorldMarkets);
}

export async function getCandles(symbol: string, timeframe: "1D" | "1W" = "1D"): Promise<Candle[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend(`/market/candles/${encodeURIComponent(symbol)}?timeframe=${timeframe}`, () => mock.mockCandles(symbol, timeframe));
}

export async function getQuote(symbol: string): Promise<Quote> {
  "use cache";
  cacheLife("minutes");
  return fromBackend(`/market/quotes/${encodeURIComponent(symbol)}`, () => mock.mockQuote(symbol));
}

export async function getStrategies(): Promise<Strategy[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/strategies", mock.mockStrategies);
}

export async function getStrategyDetail(id: string): Promise<StrategyDetail | null> {
  "use cache";
  cacheLife("minutes");
  return fromBackend(`/strategies/${encodeURIComponent(id)}`, () => mock.mockStrategyDetail(id));
}

export async function getAllStrategyDetails(): Promise<StrategyDetail[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/strategies?include=equity,trades,positions,log", mock.mockAllStrategyDetails);
}

export async function getFund(): Promise<FundSnapshot> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/fund", mock.mockFund);
}

export async function getInvestors(): Promise<Investor[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/fund/investors", mock.mockInvestors);
}

export async function getAlerts(): Promise<{ rules: AlertRule[]; events: AlertEvent[] }> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/alerts", () => ({ rules: mock.mockAlertRules(), events: mock.mockAlertEvents() }));
}

export { knownSymbols } from "./mock";

export async function getFleet(): Promise<import("./types").Vessel[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/shipping/vessels", () => mock.mockFleet());
}
