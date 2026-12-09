/**
 * Live market data. US stocks come from Alpaca when keys are set, otherwise from
 * Yahoo Finance's public endpoint. Indices (^GSPC, ^FTSE, ...) always come from Yahoo.
 * Any symbol that fails falls back to sample data marked source: "sample".
 */
import { mockCandles, mockQuote } from "../data/mock";
import type { Candle, Quote } from "../data/types";
import { INDEX_ETFS, MACRO, OTHER_ETFS, UNIVERSE, WORLD_INDICES } from "../data/universe";
import { alpacaCandles, alpacaEnabled, alpacaQuotes } from "./alpaca";
import { yahooCandles, yahooQuote } from "./yahoo";

const NAMES = new Map<string, string>([
  ...UNIVERSE.map(([s, n]) => [s, n] as [string, string]),
  ...[...INDEX_ETFS, ...WORLD_INDICES, ...OTHER_ETFS, ...MACRO].map((e) => [e.symbol, e.name] as [string, string]),
]);
/** Indices, futures and FX only exist on Yahoo; Alpaca covers US stocks and ETFs. */
const isIndex = (s: string) => s.startsWith("^") || s.includes("=") || s.endsWith(".NYB");

export function marketSource() {
  return alpacaEnabled() ? "Alpaca (IEX) + Yahoo Finance" : "Yahoo Finance";
}

/** Run async jobs with limited concurrency. */
async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

async function yahooOrSample(symbol: string): Promise<Quote> {
  try {
    return await yahooQuote(symbol, NAMES.get(symbol));
  } catch (err) {
    console.error(`[market] ${symbol}:`, (err as Error).message);
    return mockQuote(symbol);
  }
}

export async function liveQuotes(symbols: string[]): Promise<Quote[]> {
  const unique = [...new Set(symbols)];
  const bySymbol = new Map<string, Quote>();
  const stocks = unique.filter((s) => !isIndex(s));
  if (alpacaEnabled() && stocks.length) {
    try {
      for (let i = 0; i < stocks.length; i += 200) {
        (await alpacaQuotes(stocks.slice(i, i + 200), NAMES)).forEach((q) => bySymbol.set(q.symbol, q));
      }
    } catch (err) {
      console.error("[market] Alpaca quotes failed, using Yahoo:", (err as Error).message);
    }
  }
  const rest = unique.filter((s) => !bySymbol.has(s));
  (await pool(rest, 8, yahooOrSample)).forEach((q) => bySymbol.set(q.symbol, q));
  return symbols.map((s) => bySymbol.get(s)!).filter(Boolean);
}

export async function liveCandles(symbol: string, timeframe: "1D" | "1W"): Promise<{ candles: Candle[]; source: "live" | "sample" }> {
  try {
    if (alpacaEnabled() && !isIndex(symbol)) {
      const c = await alpacaCandles(symbol, timeframe);
      if (c.length > 10) return { candles: c, source: "live" };
    }
  } catch (err) {
    console.error(`[market] Alpaca candles ${symbol}:`, (err as Error).message);
  }
  try {
    const c = await yahooCandles(symbol, timeframe);
    if (c.length > 10) return { candles: c, source: "live" };
  } catch (err) {
    console.error(`[market] Yahoo candles ${symbol}:`, (err as Error).message);
  }
  return { candles: mockCandles(symbol, timeframe), source: "sample" };
}

/* Short in-memory cache for the browser polling route, so many tabs share one upstream call. */
const memo = new Map<string, { at: number; value: Quote }>();
export async function cachedQuotes(symbols: string[], ttlMs = 15_000): Promise<Quote[]> {
  const now = Date.now();
  const stale = symbols.filter((s) => (memo.get(s)?.at ?? 0) < now - ttlMs);
  if (stale.length) (await liveQuotes(stale)).forEach((q) => memo.set(q.symbol, { at: now, value: q }));
  return symbols.flatMap((s) => (memo.has(s) ? [memo.get(s)!.value] : []));
}
