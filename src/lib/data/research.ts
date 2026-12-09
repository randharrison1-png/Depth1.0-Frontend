/**
 * News, fundamentals, earnings and US economic data. Free sources only:
 * Finnhub (news, earnings calendar, backup fundamentals), Alpha Vantage
 * (fundamentals, earnings history, economy) and Yahoo (keyless news fallback).
 *
 * Each public getter catches failures and returns null or [] so a page never
 * breaks because a free API is down or out of quota. The cached inner functions
 * throw on failure, so a failed call is not cached and is retried next time.
 */
import { cacheLife } from "next/cache";
import { alphaVantageEnabled, avEarnings, avEarningsCalendar, avEconomic, avOverview, num } from "../market/alphavantage";
import { finnhubBasics, finnhubCompanyNews, finnhubEarnings, finnhubEarningsCalendar, finnhubEnabled, finnhubMarketNews } from "../market/finnhub";
import { yahooNews, type NewsItem } from "../market/yahoo";
import { UNIVERSE } from "./universe";

export type { NewsItem } from "../market/yahoo";

async function safe<T>(label: string, fn: () => Promise<T>, empty: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error(`[research] ${label}:`, (err as Error).message);
    return empty;
  }
}

/* ------------------------------------- News ------------------------------------- */

async function companyNews(symbol: string): Promise<{ items: NewsItem[]; source: string }> {
  "use cache";
  cacheLife("minutes");
  if (finnhubEnabled()) {
    try {
      const items = await finnhubCompanyNews(symbol);
      if (items.length) return { items: items.slice(0, 15), source: "Finnhub" };
    } catch (err) {
      console.error(`[research] Finnhub news ${symbol}:`, (err as Error).message);
    }
  }
  return { items: (await yahooNews(symbol, 15)).slice(0, 15), source: "Yahoo Finance" };
}

async function marketNews(): Promise<{ items: NewsItem[]; source: string }> {
  "use cache";
  cacheLife("minutes");
  if (finnhubEnabled()) {
    try {
      const items = await finnhubMarketNews();
      if (items.length) return { items: items.slice(0, 20), source: "Finnhub" };
    } catch (err) {
      console.error("[research] Finnhub market news:", (err as Error).message);
    }
  }
  return { items: await yahooNews("stock market", 20), source: "Yahoo Finance" };
}

export const getCompanyNews = (symbol: string) => safe(`news ${symbol}`, () => companyNews(symbol), { items: [], source: "" });
export const getMarketNews = () => safe("market news", marketNews, { items: [], source: "" });

/* --------------------------------- Fundamentals --------------------------------- */

export type Fundamentals = {
  source: "Alpha Vantage" | "Finnhub";
  name?: string;
  description?: string;
  industry?: string;
  /** Market cap in USD. */
  marketCap: number | null;
  pe: number | null;
  forwardPe: number | null;
  peg: number | null;
  eps: number | null;
  /** Percent values (2.1 means 2.1%). */
  dividendYield: number | null;
  profitMargin: number | null;
  roe: number | null;
  revenueGrowth: number | null;
  priceToBook: number | null;
  priceToSales: number | null;
  beta: number | null;
  targetPrice: number | null;
  exDividendDate?: string;
};

const pctOf = (v: number | null) => (v === null ? null : v * 100);

async function fundamentals(symbol: string): Promise<Fundamentals> {
  "use cache";
  cacheLife("days");
  if (alphaVantageEnabled()) {
    try {
      const o = await avOverview(symbol);
      if (o.Symbol) {
        return {
          source: "Alpha Vantage",
          name: o.Name,
          description: o.Description,
          industry: o.Industry ? `${o.Sector} · ${o.Industry}`.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase()) : undefined,
          marketCap: num(o.MarketCapitalization),
          pe: num(o.PERatio),
          forwardPe: num(o.ForwardPE),
          peg: num(o.PEGRatio),
          eps: num(o.EPS),
          dividendYield: pctOf(num(o.DividendYield)),
          profitMargin: pctOf(num(o.ProfitMargin)),
          roe: pctOf(num(o.ReturnOnEquityTTM)),
          revenueGrowth: pctOf(num(o.QuarterlyRevenueGrowthYOY)),
          priceToBook: num(o.PriceToBookRatio),
          priceToSales: num(o.PriceToSalesRatioTTM),
          beta: num(o.Beta),
          targetPrice: num(o.AnalystTargetPrice),
          exDividendDate: o.ExDividendDate && o.ExDividendDate !== "None" ? o.ExDividendDate : undefined,
        };
      }
    } catch (err) {
      console.error(`[research] Alpha Vantage overview ${symbol}:`, (err as Error).message);
    }
  }
  const { metric: m, profile } = await finnhubBasics(symbol);
  const v = (k: string) => (typeof m[k] === "number" ? (m[k] as number) : null);
  if (!Object.keys(m).length) throw new Error("no fundamentals");
  return {
    source: "Finnhub",
    name: profile.name,
    industry: profile.finnhubIndustry,
    marketCap: profile.marketCapitalization ? profile.marketCapitalization * 1e6 : null,
    pe: v("peTTM") ?? v("peBasicExclExtraTTM"),
    forwardPe: null,
    peg: null,
    eps: v("epsTTM") ?? v("epsBasicExclExtraItemsTTM"),
    dividendYield: v("dividendYieldIndicatedAnnual") ?? v("currentDividendYieldTTM"),
    profitMargin: v("netProfitMarginTTM"),
    roe: v("roeTTM"),
    revenueGrowth: v("revenueGrowthQuarterlyYoy"),
    priceToBook: v("pbQuarterly") ?? v("pbAnnual"),
    priceToSales: v("psTTM"),
    beta: v("beta"),
    targetPrice: null,
  };
}

export const getFundamentals = (symbol: string) =>
  alphaVantageEnabled() || finnhubEnabled() ? safe(`fundamentals ${symbol}`, () => fundamentals(symbol), null) : Promise.resolve(null);

/* ------------------------------- Earnings history ------------------------------- */

export type EarningsQuarter = { period: string; reported?: string; time?: string; actual: number | null; estimate: number | null; surprisePct: number | null };

async function earningsHistory(symbol: string): Promise<{ quarters: EarningsQuarter[]; source: string }> {
  "use cache";
  cacheLife("days");
  if (alphaVantageEnabled()) {
    try {
      const q = (await avEarnings(symbol)).quarterlyEarnings ?? [];
      if (q.length) {
        return {
          source: "Alpha Vantage",
          quarters: q.slice(0, 8).map((e) => ({
            period: e.fiscalDateEnding,
            reported: e.reportedDate,
            time: e.reportTime,
            actual: num(e.reportedEPS),
            estimate: num(e.estimatedEPS),
            surprisePct: num(e.surprisePercentage),
          })),
        };
      }
    } catch (err) {
      console.error(`[research] Alpha Vantage earnings ${symbol}:`, (err as Error).message);
    }
  }
  const rows = await finnhubEarnings(symbol);
  return { source: "Finnhub", quarters: rows.map((e) => ({ period: e.period, actual: e.actual, estimate: e.estimate, surprisePct: e.surprisePercent })) };
}

export const getEarningsHistory = (symbol: string) =>
  alphaVantageEnabled() || finnhubEnabled() ? safe(`earnings ${symbol}`, () => earningsHistory(symbol), { quarters: [], source: "" }) : Promise.resolve({ quarters: [], source: "" });

/* ------------------------------ Earnings calendar ------------------------------- */

export type UpcomingEarnings = { symbol: string; name: string; date: string; time?: string; epsEstimate: number | null };
const TRACKED = new Map(UNIVERSE.map(([s, n]) => [s, n] as [string, string]));

async function earningsCalendar(): Promise<{ rows: UpcomingEarnings[]; source: string }> {
  "use cache";
  cacheLife("hours");
  const horizon = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  if (finnhubEnabled()) {
    try {
      const rows = (await finnhubEarningsCalendar(30))
        .filter((e) => TRACKED.has(e.symbol))
        .map((e) => ({ symbol: e.symbol, name: TRACKED.get(e.symbol)!, date: e.date, time: e.hour, epsEstimate: e.epsEstimate }));
      return { rows: rows.sort((a, b) => a.date.localeCompare(b.date)), source: "Finnhub" };
    } catch (err) {
      console.error("[research] Finnhub earnings calendar:", (err as Error).message);
    }
  }
  const all = await avEarningsCalendar();
  const rows = all
    .filter((e) => TRACKED.has(e.symbol.replace("-", ".")) && e.reportDate >= today && e.reportDate <= horizon)
    .map((e) => {
      const symbol = e.symbol.replace("-", ".");
      return { symbol, name: TRACKED.get(symbol)!, date: e.reportDate, time: e.timeOfDay, epsEstimate: e.estimate };
    });
  return { rows: rows.sort((a, b) => a.date.localeCompare(b.date)), source: "Alpha Vantage" };
}

export const getEarningsCalendar = () =>
  finnhubEnabled() || alphaVantageEnabled() ? safe("earnings calendar", earningsCalendar, { rows: [], source: "" }) : Promise.resolve({ rows: [], source: "" });

/* --------------------------------- US economy ---------------------------------- */

export type EconomicStat = { label: string; value: number; unit: string; date: string; previous: number | null };

async function economy(): Promise<EconomicStat[]> {
  "use cache";
  cacheLife("days");
  const out: EconomicStat[] = [];
  const clean = (s: { data: { date: string; value: string }[] }) => s.data.filter((d) => Number.isFinite(Number(d.value)) && d.value !== "");
  const fed = { data: clean(await avEconomic("FEDERAL_FUNDS_RATE")) };
  out.push({ label: "Fed funds rate", value: Number(fed.data[0].value), unit: "%", date: fed.data[0].date, previous: num(fed.data[1]?.value) });
  const cpi = { data: clean(await avEconomic("CPI")) };
  const yoy = (i: number) => (Number(cpi.data[i].value) / Number(cpi.data[i + 12].value) - 1) * 100;
  out.push({ label: "CPI inflation, YoY", value: yoy(0), unit: "%", date: cpi.data[0].date, previous: yoy(1) });
  const un = { data: clean(await avEconomic("UNEMPLOYMENT")) };
  out.push({ label: "Unemployment rate", value: Number(un.data[0].value), unit: "%", date: un.data[0].date, previous: num(un.data[1]?.value) });
  return out;
}

export const getEconomy = () => (alphaVantageEnabled() ? safe("economy", economy, []) : Promise.resolve([] as EconomicStat[]));

export function researchSources() {
  return { finnhub: finnhubEnabled(), alphaVantage: alphaVantageEnabled() };
}
