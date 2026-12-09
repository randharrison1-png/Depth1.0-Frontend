/**
 * Signal detection on daily candles. Each rule looks at the latest bars and
 * reports a bullish or bearish signal; the score is bullish minus bearish.
 */
import type { Candle } from "./data/types";
import { atr, bollinger, ema, macd, rollingVwap, rsi, sma, type Series } from "./indicators";

export type SignalKind =
  | "golden-cross" | "death-cross"
  | "ema-cross-up" | "ema-cross-down"
  | "macd-cross-up" | "macd-cross-down"
  | "rsi-oversold" | "rsi-overbought"
  | "bb-break-up" | "bb-break-down" | "bb-squeeze"
  | "breakout-high" | "breakdown-low"
  | "above-vwap" | "below-vwap"
  | "volume-spike";

export type Signal = { kind: SignalKind; label: string; bias: "bull" | "bear" | "neutral"; barsAgo: number; detail?: string };

export type Snapshot = {
  close: number;
  changePct: number;
  ema9: number | null; ema21: number | null; ema50: number | null; ema200: number | null;
  sma50: number | null; sma200: number | null;
  rsi14: number | null;
  macd: number | null; macdSignal: number | null; macdHist: number | null;
  vwap20: number | null;
  atr14: number | null; atrPct: number | null;
  bbUpper: number | null; bbLower: number | null; bbPctB: number | null;
  /** Percent above (+) or below (-) the 20-day high/low range. */
  from52wHigh: number | null;
  relVolume: number | null;
  trend: "up" | "down" | "sideways";
};

export type SignalReport = { snapshot: Snapshot; signals: Signal[]; score: number };

const last = (s: Series, back = 0) => s[s.length - 1 - back] ?? null;

/** Bars since series a last crossed above (dir 1) or below (dir -1) series b, within `within` bars. */
function crossed(a: Series, b: Series, dir: 1 | -1, within: number): number | null {
  for (let k = 0; k < within; k++) {
    const i = a.length - 1 - k;
    if (i < 1) break;
    const a0 = a[i - 1], b0 = b[i - 1], a1 = a[i], b1 = b[i];
    if (a0 === null || b0 === null || a1 === null || b1 === null) continue;
    if (dir === 1 && a0 <= b0 && a1 > b1) return k;
    if (dir === -1 && a0 >= b0 && a1 < b1) return k;
  }
  return null;
}

const fmt = (v: number | null, d = 1) => (v === null ? "--" : v.toFixed(d));

export function analyze(candles: Candle[]): SignalReport | null {
  if (candles.length < 60) return null;
  const close = candles.map((c) => c.close);
  const n = candles.length;
  const e9 = ema(close, 9), e21 = ema(close, 21), e50 = ema(close, 50), e200 = ema(close, 200);
  const s50 = sma(close, 50), s200 = sma(close, 200);
  const r = rsi(close, 14);
  const m = macd(close);
  const bb = bollinger(close, 20, 2);
  const vw = rollingVwap(candles, 20);
  const a = atr(candles, 14);
  const vols = candles.map((c) => c.volume);
  const avgVol = sma(vols, 20);
  const c0 = close[n - 1];
  const year = candles.slice(-252);
  const hi52 = Math.max(...year.map((c) => c.high));

  const signals: Signal[] = [];
  const add = (kind: SignalKind, label: string, bias: Signal["bias"], barsAgo: number, detail?: string) => signals.push({ kind, label, bias, barsAgo, detail });

  let k: number | null;
  if ((k = crossed(s50, s200, 1, 10)) !== null) add("golden-cross", "Golden cross (SMA 50 over 200)", "bull", k);
  if ((k = crossed(s50, s200, -1, 10)) !== null) add("death-cross", "Death cross (SMA 50 under 200)", "bear", k);
  if ((k = crossed(e9, e21, 1, 3)) !== null) add("ema-cross-up", "EMA 9 crossed above EMA 21", "bull", k);
  if ((k = crossed(e9, e21, -1, 3)) !== null) add("ema-cross-down", "EMA 9 crossed below EMA 21", "bear", k);
  if ((k = crossed(m.line, m.signal, 1, 3)) !== null) add("macd-cross-up", "MACD crossed above signal", "bull", k);
  if ((k = crossed(m.line, m.signal, -1, 3)) !== null) add("macd-cross-down", "MACD crossed below signal", "bear", k);

  const r0 = last(r);
  if (r0 !== null && r0 < 30) add("rsi-oversold", "RSI oversold", "bull", 0, `RSI ${fmt(r0)}`);
  if (r0 !== null && r0 > 70) add("rsi-overbought", "RSI overbought", "bear", 0, `RSI ${fmt(r0)}`);

  const up = last(bb.upper), lo = last(bb.lower);
  if (up !== null && c0 > up) add("bb-break-up", "Closed above upper Bollinger band", "bull", 0);
  if (lo !== null && c0 < lo) add("bb-break-down", "Closed below lower Bollinger band", "bear", 0);
  const widths = bb.width.slice(-120).filter((v): v is number => v !== null);
  const w0 = last(bb.width);
  if (w0 !== null && widths.length > 60 && w0 <= Math.min(...widths) * 1.05) add("bb-squeeze", "Bollinger squeeze (tightest in 6 months)", "neutral", 0);

  const prior = candles.slice(-21, -1);
  if (prior.length === 20) {
    if (c0 > Math.max(...prior.map((c) => c.high))) add("breakout-high", "20-day breakout", "bull", 0);
    if (c0 < Math.min(...prior.map((c) => c.low))) add("breakdown-low", "20-day breakdown", "bear", 0);
  }

  const v0 = last(vw);
  if (v0 !== null) {
    if ((k = crossed(close, vw, 1, 3)) !== null) add("above-vwap", "Reclaimed 20-day VWAP", "bull", k);
    if ((k = crossed(close, vw, -1, 3)) !== null) add("below-vwap", "Lost 20-day VWAP", "bear", k);
  }

  const av = last(avgVol, 1);
  const relVolume = av ? vols[n - 1] / av : null;
  if (relVolume !== null && relVolume >= 2) add("volume-spike", "Volume spike", candles[n - 1].close >= candles[n - 1].open ? "bull" : "bear", 0, `${relVolume.toFixed(1)}x average`);

  const e50v = last(e50), e200v = last(e200);
  const trend: Snapshot["trend"] =
    e50v !== null && e200v !== null && c0 > e50v && e50v > e200v ? "up" : e50v !== null && e200v !== null && c0 < e50v && e50v < e200v ? "down" : "sideways";

  const a0 = last(a);
  const snapshot: Snapshot = {
    close: c0,
    changePct: (c0 / close[n - 2] - 1) * 100,
    ema9: last(e9), ema21: last(e21), ema50: e50v, ema200: e200v,
    sma50: last(s50), sma200: last(s200),
    rsi14: r0,
    macd: last(m.line), macdSignal: last(m.signal), macdHist: last(m.hist),
    vwap20: v0,
    atr14: a0, atrPct: a0 !== null ? (a0 / c0) * 100 : null,
    bbUpper: up, bbLower: lo, bbPctB: up !== null && lo !== null && up !== lo ? (c0 - lo) / (up - lo) : null,
    from52wHigh: (c0 / hi52 - 1) * 100,
    relVolume,
    trend,
  };
  const score = signals.reduce((s, x) => s + (x.bias === "bull" ? 1 : x.bias === "bear" ? -1 : 0), 0) + (trend === "up" ? 1 : trend === "down" ? -1 : 0);
  return { snapshot, signals, score };
}
