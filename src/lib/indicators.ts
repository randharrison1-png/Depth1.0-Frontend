/**
 * Technical indicators on OHLCV candles. Every function returns an array the
 * same length as its input, with null during the warm-up period, so results
 * line up bar for bar with the candles.
 */
import type { Candle } from "./data/types";

export type Series = (number | null)[];

export function sma(values: number[], n: number): Series {
  const out: Series = new Array(values.length).fill(null);
  let sum = 0;
  values.forEach((v, i) => {
    sum += v;
    if (i >= n) sum -= values[i - n];
    if (i >= n - 1) out[i] = sum / n;
  });
  return out;
}

/** Exponential moving average, seeded with the SMA of the first n values. */
export function ema(values: number[], n: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length < n) return out;
  const k = 2 / (n + 1);
  let prev = values.slice(0, n).reduce((s, v) => s + v, 0) / n;
  out[n - 1] = prev;
  for (let i = n; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** EMA over a series that itself has a warm-up (e.g. the MACD line). */
function emaOf(series: Series, n: number): Series {
  const start = series.findIndex((v) => v !== null);
  if (start < 0) return series.map(() => null);
  const tail = ema(series.slice(start) as number[], n);
  return [...new Array(start).fill(null), ...tail];
}

export function bollinger(values: number[], n = 20, mult = 2) {
  const mid = sma(values, n);
  const upper: Series = [], lower: Series = [], width: Series = [];
  values.forEach((_, i) => {
    const m = mid[i];
    if (m === null) {
      upper.push(null);
      lower.push(null);
      width.push(null);
      return;
    }
    const slice = values.slice(i - n + 1, i + 1);
    const sd = Math.sqrt(slice.reduce((s, v) => s + (v - m) ** 2, 0) / n);
    upper.push(m + mult * sd);
    lower.push(m - mult * sd);
    width.push((2 * mult * sd) / m);
  });
  return { mid, upper, lower, width };
}

/** Wilder's RSI. */
export function rsi(values: number[], n = 14): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length <= n) return out;
  let gain = 0, loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  out[n] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = n + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

export function macd(values: number[], fast = 12, slow = 26, signal = 9) {
  const f = ema(values, fast), s = ema(values, slow);
  const line: Series = values.map((_, i) => (f[i] !== null && s[i] !== null ? f[i]! - s[i]! : null));
  const sig = emaOf(line, signal);
  const hist: Series = line.map((v, i) => (v !== null && sig[i] !== null ? v - sig[i]! : null));
  return { line, signal: sig, hist };
}

/** Average true range (Wilder). */
export function atr(c: Candle[], n = 14): Series {
  const tr = c.map((b, i) => (i === 0 ? b.high - b.low : Math.max(b.high - b.low, Math.abs(b.high - c[i - 1].close), Math.abs(b.low - c[i - 1].close))));
  const out: Series = new Array(c.length).fill(null);
  if (c.length < n) return out;
  let prev = tr.slice(0, n).reduce((s, v) => s + v, 0) / n;
  out[n - 1] = prev;
  for (let i = n; i < c.length; i++) {
    prev = (prev * (n - 1) + tr[i]) / n;
    out[i] = prev;
  }
  return out;
}

/** Slow stochastic %K / %D. */
export function stochastic(c: Candle[], n = 14, smoothK = 3, d = 3) {
  const raw: Series = c.map((_, i) => {
    if (i < n - 1) return null;
    const w = c.slice(i - n + 1, i + 1);
    const hi = Math.max(...w.map((b) => b.high)), lo = Math.min(...w.map((b) => b.low));
    return hi === lo ? 50 : ((c[i].close - lo) / (hi - lo)) * 100;
  });
  const k = smoothSeries(raw, smoothK);
  return { k, d: smoothSeries(k, d) };
}

function smoothSeries(series: Series, n: number): Series {
  return series.map((_, i) => {
    if (i < n - 1) return null;
    const w = series.slice(i - n + 1, i + 1);
    return w.some((v) => v === null) ? null : (w as number[]).reduce((s, v) => s + v, 0) / n;
  });
}

const typical = (b: Candle) => (b.high + b.low + b.close) / 3;

/** Session VWAP for intraday bars: cumulative from the first bar, reset each New York day. */
export function sessionVwap(c: Candle[]): Series {
  const day = (t: number) => new Date(t * 1000).toLocaleDateString("en-US", { timeZone: "America/New_York" });
  let pv = 0, vol = 0, current = "";
  return c.map((b) => {
    const d = day(b.time);
    if (d !== current) {
      pv = 0;
      vol = 0;
      current = d;
    }
    pv += typical(b) * b.volume;
    vol += b.volume;
    return vol ? pv / vol : null;
  });
}

/** Rolling volume-weighted average price over n bars (used on daily charts). */
export function rollingVwap(c: Candle[], n = 20): Series {
  return c.map((_, i) => {
    if (i < n - 1) return null;
    let pv = 0, vol = 0;
    for (let j = i - n + 1; j <= i; j++) {
      pv += typical(c[j]) * c[j].volume;
      vol += c[j].volume;
    }
    return vol ? pv / vol : null;
  });
}

/** On-balance volume. */
export function obv(c: Candle[]): Series {
  let total = 0;
  return c.map((b, i) => {
    if (i > 0) total += b.close > c[i - 1].close ? b.volume : b.close < c[i - 1].close ? -b.volume : 0;
    return total;
  });
}
