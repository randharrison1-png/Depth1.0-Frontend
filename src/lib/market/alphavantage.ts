/**
 * Alpha Vantage free tier: 25 calls a day and 1 call a second. Used for
 * company fundamentals, earnings history and US economic data, all of which
 * change slowly, so callers cache results for a day. Needs ALPHA_VANTAGE_API_KEY.
 */
const BASE = "https://www.alphavantage.co/query";
const key = () => process.env.ALPHA_VANTAGE_API_KEY;
export const alphaVantageEnabled = () => Boolean(key());

/* Queue calls so we never exceed one request per second. */
let queue: Promise<unknown> = Promise.resolve();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call(params: Record<string, string>): Promise<Response> {
  const apikey = key();
  if (!apikey) throw new Error("Alpha Vantage key not set");
  const run = queue.then(async () => {
    const res = await fetch(`${BASE}?${new URLSearchParams({ ...params, apikey })}`, { signal: AbortSignal.timeout(10000) });
    await wait(1100);
    return res;
  });
  queue = run.catch(() => undefined);
  const res = await run;
  if (!res.ok) throw new Error(`Alpha Vantage ${params.function}: ${res.status}`);
  return res;
}

async function json<T>(params: Record<string, string>): Promise<T> {
  const body = (await (await call(params)).json()) as T & { Information?: string; Note?: string; "Error Message"?: string };
  const problem = body.Information ?? body.Note ?? body["Error Message"];
  if (problem) throw new Error(`Alpha Vantage ${params.function}: ${problem.slice(0, 120)}`);
  return body;
}

/** Alpha Vantage writes missing values as "None" or "-". */
export const num = (v: string | undefined): number | null => {
  if (v === undefined || v === "None" || v === "-" || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export type AvOverview = Record<string, string>;
export const avOverview = (symbol: string) => json<AvOverview>({ function: "OVERVIEW", symbol });

export type AvQuarter = { fiscalDateEnding: string; reportedDate: string; reportedEPS: string; estimatedEPS: string; surprisePercentage: string; reportTime?: string };
export const avEarnings = (symbol: string) => json<{ quarterlyEarnings?: AvQuarter[] }>({ function: "EARNINGS", symbol });

export type AvSeries = { name: string; unit: string; data: { date: string; value: string }[] };
export const avEconomic = (fn: "FEDERAL_FUNDS_RATE" | "CPI" | "UNEMPLOYMENT" | "TREASURY_YIELD", extra: Record<string, string> = {}) =>
  json<AvSeries>({ function: fn, interval: "monthly", ...extra });

/** Upcoming earnings for all US companies, as CSV. One call covers the whole market. */
export async function avEarningsCalendar() {
  const text = await (await call({ function: "EARNINGS_CALENDAR", horizon: "3month" })).text();
  if (text.trimStart().startsWith("{")) throw new Error(`Alpha Vantage EARNINGS_CALENDAR: ${text.slice(0, 120)}`);
  // Columns: symbol,name,reportDate,fiscalDateEnding,estimate,currency[,timeOfTheDay].
  // Names can contain commas, so locate fields by the two date cells instead of by position.
  return text
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .flatMap((line) => {
      const cells = line.split(",");
      const d = cells.findIndex((c) => /^\d{4}-\d{2}-\d{2}$/.test(c));
      if (d < 0) return [];
      return [{ symbol: cells[0], reportDate: cells[d], estimate: num(cells[d + 2]), timeOfDay: cells[d + 4] }];
    });
}
