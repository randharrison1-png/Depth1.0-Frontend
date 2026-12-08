/**
 * Strategy performance metrics computed from a daily equity series.
 * The backend may precompute these later; the formulas here are the reference.
 */
import type { EquityPoint, Trade } from "./data/types";

const TRADING_DAYS = 252;

export type StrategyMetrics = {
  totalReturn: number;
  cagr: number;
  volatility: number;
  sharpe: number;
  sortino: number;
  maxDrawdown: number;
  calmar: number;
  dayReturn: number;
  mtdReturn: number;
  ytdReturn: number;
  winRate: number;
  profitFactor: number;
  totalTrades: number;
  avgWin: number;
  avgLoss: number;
};

export function dailyReturns(values: number[]) {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) out.push(values[i] / values[i - 1] - 1);
  return out;
}

const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const std = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(mean(a.map((v) => (v - m) ** 2)));
};

export function drawdownSeries(values: number[]) {
  let peak = -Infinity;
  return values.map((v) => {
    peak = Math.max(peak, v);
    return v / peak - 1;
  });
}

function returnSince(points: EquityPoint[], prefix: string) {
  const last = points[points.length - 1];
  const idx = points.findIndex((p) => p.date.startsWith(prefix));
  if (idx <= 0) return last.equity / points[0].equity - 1;
  return last.equity / points[idx - 1].equity - 1;
}

export function computeMetrics(points: EquityPoint[], trades: Trade[] = []): StrategyMetrics {
  const values = points.map((p) => p.equity);
  const rets = dailyReturns(values);
  const years = Math.max(values.length / TRADING_DAYS, 1 / TRADING_DAYS);
  const totalReturn = values[values.length - 1] / values[0] - 1;
  const cagr = (1 + totalReturn) ** (1 / years) - 1;
  const volatility = std(rets) * Math.sqrt(TRADING_DAYS);
  const sharpe = volatility ? (mean(rets) * TRADING_DAYS) / volatility : 0;
  const downside = Math.sqrt(mean(rets.map((r) => Math.min(r, 0) ** 2))) * Math.sqrt(TRADING_DAYS);
  const sortino = downside ? (mean(rets) * TRADING_DAYS) / downside : 0;
  const maxDrawdown = Math.min(...drawdownSeries(values));
  const lastDate = points[points.length - 1].date;
  const closed = trades.filter((t) => t.pnl !== null);
  const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.pnl ?? 0) <= 0);
  const grossWin = wins.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + (t.pnl ?? 0), 0));
  return {
    totalReturn,
    cagr,
    volatility,
    sharpe,
    sortino,
    maxDrawdown,
    calmar: maxDrawdown ? cagr / Math.abs(maxDrawdown) : 0,
    dayReturn: rets[rets.length - 1] ?? 0,
    mtdReturn: returnSince(points, lastDate.slice(0, 7)),
    ytdReturn: returnSince(points, lastDate.slice(0, 4)),
    winRate: closed.length ? wins.length / closed.length : 0,
    profitFactor: grossLoss ? grossWin / grossLoss : 0,
    totalTrades: trades.length,
    avgWin: wins.length ? grossWin / wins.length : 0,
    avgLoss: losses.length ? -grossLoss / losses.length : 0,
  };
}

/** Monthly returns as { year: { month(1-12): return } }. */
export function monthlyReturns(points: EquityPoint[]) {
  const out = new Map<number, Map<number, number>>();
  let prevEnd = points[0].equity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const next = points[i + 1];
    if (!next || next.date.slice(0, 7) !== p.date.slice(0, 7)) {
      const y = Number(p.date.slice(0, 4));
      const m = Number(p.date.slice(5, 7));
      if (!out.has(y)) out.set(y, new Map());
      out.get(y)!.set(m, p.equity / prevEnd - 1);
      prevEnd = p.equity;
    }
  }
  return out;
}

export function correlation(a: number[], b: number[]) {
  const n = Math.min(a.length, b.length);
  const x = a.slice(-n);
  const y = b.slice(-n);
  const mx = mean(x);
  const my = mean(y);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (x[i] - mx) * (y[i] - my);
    dx += (x[i] - mx) ** 2;
    dy += (y[i] - my) ** 2;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

export function rolling(values: number[], window: number, fn: (slice: number[]) => number) {
  const out: (number | null)[] = [];
  for (let i = 0; i < values.length; i++) out.push(i + 1 < window ? null : fn(values.slice(i + 1 - window, i + 1)));
  return out;
}

export function rollingSharpe(rets: number[], window = 63) {
  return rolling(rets, window, (s) => {
    const sd = std(s);
    return sd ? (mean(s) / sd) * Math.sqrt(TRADING_DAYS) : 0;
  });
}

export const pct = (v: number, digits = 2) => `${v > 0 ? "+" : v < 0 ? "-" : ""}${Math.abs(v * 100).toFixed(digits)}%`;
export const usd = (v: number, digits = 0) =>
  `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const compactUsd = (v: number) => {
  const a = Math.abs(v);
  const s = a >= 1e12 ? `${(a / 1e12).toFixed(2)}T` : a >= 1e9 ? `${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}K` : a.toFixed(0);
  return `${v < 0 ? "-" : ""}$${s}`;
};
