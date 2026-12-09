/**
 * Data access for server components.
 *
 * Market data is live (src/lib/market): Alpaca when keys are set, otherwise Yahoo Finance.
 * Strategy, fund, investor and alert data come only from the Depth1.0 backend
 * (DEPTH_API_URL). Until it exists those getters return nothing and pages show N/A.
 * Endpoint paths and response shapes are documented in docs/BACKEND-API.md.
 */
import { cacheLife } from "next/cache";
import { liveCandles, liveQuotes } from "../market";
import { yahooIntraday } from "../market/yahoo";
import { analyze, type SignalReport } from "../signals";
import * as mock from "./mock";
import type { AlertEvent, AlertRule, Candle, FundSnapshot, HeatmapStock, Investor, Quote, Strategy, StrategyDetail, Vessel, WorldMarket } from "./types";
import { DEFAULT_WATCHLIST, INDEX_ETFS, MACRO, OTHER_ETFS, UNIVERSE } from "./universe";

export type { AlertEvent, AlertRule, Candle, FundSnapshot, HeatmapStock, Investor, Quote, Strategy, StrategyDetail, WorldMarket } from "./types";

const API = process.env.DEPTH_API_URL;
const API_KEY = process.env.DEPTH_API_KEY;

/** False until the Depth1.0 backend is connected. */
export const backendConnected = Boolean(API);

async function fromBackend<T>(path: string, empty: T): Promise<T> {
  if (!API) return empty;
  try {
    const res = await fetch(`${API}${path}`, {
      headers: API_KEY ? { Authorization: `Bearer ${API_KEY}` } : undefined,
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[data] ${path} failed:`, err);
    return empty;
  }
}

/* ------------------------------- Live market data ------------------------------- */

export async function getIndices(): Promise<(Quote & { index: string })[]> {
  "use cache";
  cacheLife("minutes");
  const quotes = await liveQuotes(INDEX_ETFS.map((e) => e.symbol));
  return quotes.map((q) => ({ ...q, index: INDEX_ETFS.find((e) => e.symbol === q.symbol)?.index ?? q.symbol }));
}

export async function getWatchlist(): Promise<Quote[]> {
  "use cache";
  cacheLife("minutes");
  return liveQuotes(DEFAULT_WATCHLIST);
}

export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  "use cache";
  cacheLife("minutes");
  return liveQuotes(symbols);
}

export async function getQuote(symbol: string): Promise<Quote> {
  "use cache";
  cacheLife("minutes");
  return (await liveQuotes([symbol]))[0] ?? mock.mockQuote(symbol);
}

export async function getHeatmap(): Promise<HeatmapStock[]> {
  "use cache";
  cacheLife("minutes");
  const quotes = await liveQuotes(UNIVERSE.map((u) => u[0]));
  const bySymbol = new Map(quotes.map((q) => [q.symbol, q]));
  return UNIVERSE.map(([symbol, name, sector, capB]) => ({
    symbol,
    name,
    sector,
    marketCap: capB,
    changePct: bySymbol.get(symbol)?.changePct ?? 0,
    source: bySymbol.get(symbol)?.source ?? "sample",
  }));
}

export async function getWorldMarkets(): Promise<WorldMarket[]> {
  "use cache";
  cacheLife("minutes");
  const base = mock.mockWorldMarkets();
  const quotes = await liveQuotes(base.map((m) => m.proxy));
  return base.map((m) => {
    const q = quotes.find((x) => x.symbol === m.proxy);
    return q ? { ...m, changePct: q.changePct, intraday: q.intraday, price: q.price, source: q.source } : m;
  });
}

export async function getCandles(symbol: string, timeframe: "1D" | "1W" = "1D"): Promise<Candle[]> {
  "use cache";
  cacheLife("minutes");
  return (await liveCandles(symbol, timeframe)).candles;
}

/** Rates, VIX, commodities and FX, grouped for display. */
export async function getMacro() {
  "use cache";
  cacheLife("minutes");
  const quotes = await liveQuotes(MACRO.map((m) => m.symbol));
  return (["Rates", "Volatility", "Commodities", "FX"] as const).map((group) => ({
    group,
    quotes: quotes.filter((q) => MACRO.find((m) => m.symbol === q.symbol)?.group === group),
  }));
}

/** Today's 5-minute bars. Empty when the feed is unavailable (no sample fallback). */
export async function getIntraday(symbol: string): Promise<Candle[]> {
  "use cache";
  cacheLife("minutes");
  try {
    return await yahooIntraday(symbol);
  } catch (err) {
    console.error(`[market] intraday ${symbol}:`, (err as Error).message);
    return [];
  }
}

export type ScanRow = SignalReport & { symbol: string; name: string; sector: string; live: boolean };

/** Runs the signal rules over daily candles for every tracked stock. Refreshed every 15 minutes. */
export async function getSignalScan(): Promise<ScanRow[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const rows: ScanRow[] = [];
  const queue = [...UNIVERSE];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let u = queue.shift(); u; u = queue.shift()) {
        const [symbol, name, sector] = u;
        const { candles, source } = await liveCandles(symbol, "1D");
        const report = analyze(candles);
        if (report) rows.push({ symbol, name, sector, live: source === "live", ...report });
      }
    }),
  );
  return rows.sort((a, b) => b.score - a.score || a.symbol.localeCompare(b.symbol));
}

export function knownSymbols() {
  return [...UNIVERSE.map((u) => u[0]), ...INDEX_ETFS.map((e) => e.symbol), ...OTHER_ETFS.map((e) => e.symbol), ...MACRO.map((e) => e.symbol)];
}

/* ------------------------- Backend only: N/A until connected ------------------------- */

export async function getStrategies(): Promise<Strategy[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/strategies", []);
}

export async function getStrategyDetail(id: string): Promise<StrategyDetail | null> {
  "use cache";
  cacheLife("minutes");
  return fromBackend(`/strategies/${encodeURIComponent(id)}`, null);
}

export async function getAllStrategyDetails(): Promise<StrategyDetail[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/strategies?include=equity,trades,positions,log", []);
}

export async function getFund(): Promise<FundSnapshot | null> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/fund", null);
}

export async function getInvestors(): Promise<Investor[]> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/fund/investors", []);
}

export async function getAlerts(): Promise<{ rules: AlertRule[]; events: AlertEvent[] }> {
  "use cache";
  cacheLife("minutes");
  return fromBackend("/alerts", { rules: [], events: [] });
}

/* ------------------------------------ Shipping ------------------------------------ */

export async function getFleet(): Promise<Vessel[]> {
  "use cache";
  cacheLife("minutes");
  return mock.mockFleet();
}
