/**
 * Yahoo Finance public chart endpoint. No API key. Unofficial, so every caller
 * falls back gracefully if it changes or rate-limits.
 */
import type { Candle, Quote } from "../data/types";

const BASE = "https://query1.finance.yahoo.com/v8/finance/chart/";
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; depth-dashboard/1.0)", Accept: "application/json" };

/** Yahoo spells share classes with a dash (BRK-B). */
export const toYahoo = (symbol: string) => (/^[A-Z]+\.[A-Z]$/.test(symbol) ? symbol.replace(".", "-") : symbol);

type ChartResult = {
  meta: {
    symbol: string;
    longName?: string;
    shortName?: string;
    regularMarketPrice: number;
    chartPreviousClose?: number;
    previousClose?: number;
    regularMarketVolume?: number;
  };
  timestamp?: number[];
  indicators: { quote: { open: (number | null)[]; high: (number | null)[]; low: (number | null)[]; close: (number | null)[]; volume: (number | null)[] }[] };
};

export async function yahooChart(symbol: string, range: string, interval: string): Promise<ChartResult> {
  const url = `${BASE}${encodeURIComponent(toYahoo(symbol))}?range=${range}&interval=${interval}&includePrePost=false`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Yahoo ${symbol}: ${res.status}`);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result?.meta?.regularMarketPrice) throw new Error(`Yahoo ${symbol}: no data`);
  return result as ChartResult;
}

export async function yahooQuote(symbol: string, name?: string): Promise<Quote> {
  const r = await yahooChart(symbol, "1d", "5m");
  const price = r.meta.regularMarketPrice;
  const prev = r.meta.chartPreviousClose ?? r.meta.previousClose ?? price;
  const closes = (r.indicators.quote[0]?.close ?? []).filter((v): v is number => v !== null);
  return {
    symbol,
    name: name ?? r.meta.longName ?? r.meta.shortName ?? symbol,
    price,
    change: price - prev,
    changePct: prev ? ((price - prev) / prev) * 100 : 0,
    volume: r.meta.regularMarketVolume ?? 0,
    intraday: closes.length > 1 ? closes : [prev, price],
    source: "live",
  };
}

export async function yahooCandles(symbol: string, timeframe: "1D" | "1W"): Promise<Candle[]> {
  const r = timeframe === "1D" ? await yahooChart(symbol, "2y", "1d") : await yahooChart(symbol, "10y", "1wk");
  const q = r.indicators.quote[0];
  const out: Candle[] = [];
  (r.timestamp ?? []).forEach((t, i) => {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if (o === null || h === null || l === null || c === null) return;
    // Daily bars: align to midnight UTC so the chart shows one bar per day.
    const day = Math.floor(t / 86400) * 86400;
    if (out.length && out[out.length - 1].time === day) return;
    out.push({ time: day, open: o, high: h, low: l, close: c, volume: q.volume[i] ?? 0 });
  });
  return out;
}

export type NewsItem = { id: string; headline: string; source: string; url: string; time: number; summary?: string; related?: string };

/** Headlines from Yahoo's public search endpoint. No key; used when Finnhub is not set up. */
export async function yahooNews(query: string, count = 12): Promise<NewsItem[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(toYahoo(query))}&newsCount=${count}&quotesCount=0`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Yahoo news ${query}: ${res.status}`);
  const json = (await res.json()) as { news?: { uuid: string; title: string; publisher: string; link: string; providerPublishTime: number }[] };
  return (json.news ?? []).map((n) => ({ id: n.uuid, headline: n.title, source: n.publisher, url: n.link, time: n.providerPublishTime }));
}

/** Today's (or the last session's) 5-minute bars with real timestamps, for intraday VWAP. */
export async function yahooIntraday(symbol: string): Promise<Candle[]> {
  const r = await yahooChart(symbol, "1d", "5m");
  const q = r.indicators.quote[0];
  const out: Candle[] = [];
  (r.timestamp ?? []).forEach((t, i) => {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if (o === null || h === null || l === null || c === null) return;
    out.push({ time: t, open: o, high: h, low: l, close: c, volume: q.volume[i] ?? 0 });
  });
  return out;
}
