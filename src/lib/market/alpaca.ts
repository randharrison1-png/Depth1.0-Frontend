/**
 * Alpaca Market Data (free IEX feed). Used for US stocks when
 * ALPACA_API_KEY_ID and ALPACA_API_SECRET_KEY are set.
 * Docs: https://docs.alpaca.markets/reference/stocksnapshots
 */
import type { Candle, Quote } from "../data/types";

const BASE = "https://data.alpaca.markets/v2/stocks";

export const alpacaEnabled = () => Boolean(process.env.ALPACA_API_KEY_ID && process.env.ALPACA_API_SECRET_KEY);

function headers() {
  return {
    "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "",
    "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "",
    Accept: "application/json",
  };
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: headers(), signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Alpaca ${path}: ${res.status}`);
  return (await res.json()) as T;
}

type Bar = { t: string; o: number; h: number; l: number; c: number; v: number };
type Snapshot = { latestTrade?: { p: number }; dailyBar?: Bar; prevDailyBar?: Bar; minuteBar?: Bar };

/** Quotes for many symbols in two requests: snapshots plus today's 5-minute bars. */
export async function alpacaQuotes(symbols: string[], names: Map<string, string>): Promise<Quote[]> {
  const list = symbols.join(",");
  const snaps = await get<Record<string, Snapshot>>(`/snapshots?symbols=${encodeURIComponent(list)}&feed=iex`);
  const start = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  let bars: Record<string, Bar[]> = {};
  try {
    const b = await get<{ bars: Record<string, Bar[]> }>(`/bars?symbols=${encodeURIComponent(list)}&timeframe=5Min&start=${start}&feed=iex&limit=10000`);
    bars = b.bars ?? {};
  } catch {
    /* sparklines are optional */
  }
  return symbols.flatMap((symbol) => {
    const s = snaps[symbol];
    const price = s?.latestTrade?.p ?? s?.dailyBar?.c;
    if (!s || !price) return [];
    const prev = s.prevDailyBar?.c ?? price;
    const intraday = (bars[symbol] ?? []).map((x) => x.c);
    return [
      {
        symbol,
        name: names.get(symbol) ?? symbol,
        price,
        change: price - prev,
        changePct: prev ? ((price - prev) / prev) * 100 : 0,
        volume: s.dailyBar?.v ?? 0,
        intraday: intraday.length > 1 ? intraday : [prev, price],
        source: "live" as const,
      },
    ];
  });
}

export async function alpacaCandles(symbol: string, timeframe: "1D" | "1W"): Promise<Candle[]> {
  const years = timeframe === "1D" ? 2 : 10;
  const start = new Date(Date.now() - years * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const tf = timeframe === "1D" ? "1Day" : "1Week";
  const out: Candle[] = [];
  let token: string | undefined;
  do {
    const page = await get<{ bars: Bar[] | null; next_page_token?: string | null }>(
      `/${encodeURIComponent(symbol)}/bars?timeframe=${tf}&start=${start}&adjustment=split&feed=iex&limit=10000${token ? `&page_token=${token}` : ""}`,
    );
    (page.bars ?? []).forEach((b) => out.push({ time: Math.floor(Date.parse(b.t) / 1000 / 86400) * 86400, open: b.o, high: b.h, low: b.l, close: b.c, volume: b.v }));
    token = page.next_page_token ?? undefined;
  } while (token);
  return out;
}
