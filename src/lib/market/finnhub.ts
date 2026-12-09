/**
 * Finnhub free tier (60 calls/minute): company and market news, earnings
 * calendar, basic financials. Needs FINNHUB_API_KEY; every caller falls back
 * when it is missing.
 */
import type { NewsItem } from "./yahoo";

const BASE = "https://finnhub.io/api/v1";
const key = () => process.env.FINNHUB_API_KEY;
export const finnhubEnabled = () => Boolean(key());

async function get<T>(path: string, params: Record<string, string>): Promise<T> {
  const token = key();
  if (!token) throw new Error("Finnhub key not set");
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}${path}?${qs}`, { headers: { "X-Finnhub-Token": token }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Finnhub ${path}: ${res.status}`);
  return (await res.json()) as T;
}

const day = (d: Date) => d.toISOString().slice(0, 10);

type FinnhubNews = { id: number; headline: string; source: string; url: string; datetime: number; summary?: string; related?: string };
const toNews = (n: FinnhubNews): NewsItem => ({ id: String(n.id), headline: n.headline, source: n.source, url: n.url, time: n.datetime, summary: n.summary || undefined, related: n.related || undefined });

export async function finnhubCompanyNews(symbol: string, days = 10): Promise<NewsItem[]> {
  const to = new Date();
  const from = new Date(Date.now() - days * 86400_000);
  const rows = await get<FinnhubNews[]>("/company-news", { symbol, from: day(from), to: day(to) });
  return rows.sort((a, b) => b.datetime - a.datetime).map(toNews);
}

export async function finnhubMarketNews(): Promise<NewsItem[]> {
  const rows = await get<FinnhubNews[]>("/news", { category: "general" });
  return rows.sort((a, b) => b.datetime - a.datetime).map(toNews);
}

export type EarningsEvent = { symbol: string; date: string; hour?: "bmo" | "amc" | "dmh" | string; epsEstimate: number | null; epsActual: number | null; revenueEstimate: number | null };

export async function finnhubEarningsCalendar(days = 14): Promise<EarningsEvent[]> {
  const from = new Date();
  const to = new Date(Date.now() + days * 86400_000);
  const json = await get<{ earningsCalendar?: { symbol: string; date: string; hour?: string; epsEstimate: number | null; epsActual: number | null; revenueEstimate: number | null }[] }>(
    "/calendar/earnings",
    { from: day(from), to: day(to) },
  );
  return (json.earningsCalendar ?? []).map((e) => ({ symbol: e.symbol, date: e.date, hour: e.hour, epsEstimate: e.epsEstimate, epsActual: e.epsActual, revenueEstimate: e.revenueEstimate }));
}

export type FinnhubMetrics = Record<string, number | undefined>;

export async function finnhubBasics(symbol: string) {
  const [metric, profile] = await Promise.all([
    get<{ metric?: FinnhubMetrics }>("/stock/metric", { symbol, metric: "all" }),
    get<{ name?: string; finnhubIndustry?: string; marketCapitalization?: number; weburl?: string }>("/stock/profile2", { symbol }).catch(() => ({}) as Record<string, undefined>),
  ]);
  return { metric: metric.metric ?? {}, profile };
}

export async function finnhubEarnings(symbol: string) {
  return get<{ period: string; actual: number | null; estimate: number | null; surprisePercent: number | null }[]>("/stock/earnings", { symbol });
}
