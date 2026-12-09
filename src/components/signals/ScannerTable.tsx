"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ScanRow } from "@/lib/data";

type Key = "symbol" | "score" | "changePct" | "rsi14" | "macdHist" | "vsVwap" | "vsEma50" | "vsEma200" | "relVolume" | "atrPct";
const COLS: { key: Key; label: string; digits?: number; suffix?: string }[] = [
  { key: "changePct", label: "Chg %", digits: 2, suffix: "%" },
  { key: "rsi14", label: "RSI", digits: 1 },
  { key: "macdHist", label: "MACD h", digits: 2 },
  { key: "vsVwap", label: "vs VWAP20", digits: 1, suffix: "%" },
  { key: "vsEma50", label: "vs EMA50", digits: 1, suffix: "%" },
  { key: "vsEma200", label: "vs EMA200", digits: 1, suffix: "%" },
  { key: "relVolume", label: "Rel vol", digits: 2, suffix: "x" },
  { key: "atrPct", label: "ATR %", digits: 1, suffix: "%" },
];

const pctFrom = (close: number, v: number | null) => (v === null ? null : (close / v - 1) * 100);

export function ScannerTable({ rows }: { rows: ScanRow[] }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "score", dir: -1 });
  const [sector, setSector] = useState("All");
  const [bias, setBias] = useState<"all" | "bull" | "bear">("all");
  const sectors = useMemo(() => ["All", ...[...new Set(rows.map((r) => r.sector))].sort()], [rows]);

  const table = useMemo(() => {
    const flat = rows.map((r) => {
      const s = r.snapshot;
      return {
        r,
        symbol: r.symbol,
        score: r.score,
        changePct: s.changePct,
        rsi14: s.rsi14,
        macdHist: s.macdHist,
        vsVwap: pctFrom(s.close, s.vwap20),
        vsEma50: pctFrom(s.close, s.ema50),
        vsEma200: pctFrom(s.close, s.ema200),
        relVolume: s.relVolume,
        atrPct: s.atrPct,
      };
    });
    return flat
      .filter((x) => (sector === "All" || x.r.sector === sector) && (bias === "all" || (bias === "bull" ? x.score > 0 : x.score < 0)))
      .sort((a, b) => {
        const va = a[sort.key], vb = b[sort.key];
        if (typeof va === "string" || typeof vb === "string") return String(va).localeCompare(String(vb)) * sort.dir;
        return ((va ?? -Infinity) - (vb ?? -Infinity)) * sort.dir;
      });
  }, [rows, sort, sector, bias]);

  const head = (key: Key, label: string, right = true) => (
    <th className={`label cursor-pointer select-none py-1.5 font-medium hover:text-primary ${right ? "text-right" : "text-left"}`} onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))}>
      {label}
      {sort.key === key ? (sort.dir === -1 ? " ▼" : " ▲") : ""}
    </th>
  );
  const btn = (on: boolean) => `numeric-data h-7 cursor-pointer border px-2.5 text-[11px] ${on ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-background text-secondary hover:text-primary"}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1">
        {(["all", "bull", "bear"] as const).map((b) => (
          <button key={b} className={btn(bias === b)} onClick={() => setBias(b)}>
            {b === "all" ? "All" : b === "bull" ? "Bullish" : "Bearish"}
          </button>
        ))}
        <span className="mx-2 h-4 w-px bg-border" />
        <select value={sector} onChange={(e) => setSector(e.target.value)} className="numeric-data h-7 border border-border bg-background px-2 text-[11px] text-primary">
          {sectors.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className="ml-auto text-[11px] text-secondary">{table.length} stocks</span>
      </div>
      <div className="overflow-x-auto">
        <table className="numeric-data w-full min-w-[880px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              {head("symbol", "Symbol", false)}
              <th className="label py-1.5 text-left font-medium">Trend</th>
              {COLS.map((c) => head(c.key, c.label))}
              {head("score", "Score")}
              <th className="label py-1.5 pl-3 text-left font-medium">Signals</th>
            </tr>
          </thead>
          <tbody>
            {table.map((x) => (
              <tr key={x.symbol} className="border-b border-border/60 hover:bg-elevated">
                <td className="py-1.5">
                  <Link href={`/markets/${encodeURIComponent(x.symbol)}`} className="ticker hover:underline">
                    {x.symbol}
                  </Link>
                  {!x.r.live && <span className="ml-1 text-[10px] text-signal">SAMPLE</span>}
                </td>
                <td className={`py-1.5 font-sans text-xs ${x.r.snapshot.trend === "down" ? "text-negative" : x.r.snapshot.trend === "up" ? "text-primary" : "text-secondary"}`}>
                  {x.r.snapshot.trend === "up" ? "▲ Up" : x.r.snapshot.trend === "down" ? "▼ Down" : "– Side"}
                </td>
                {COLS.map((c) => {
                  const v = x[c.key] as number | null;
                  const neg = v !== null && (c.key === "rsi14" ? v > 70 : c.key === "relVolume" || c.key === "atrPct" ? false : v < 0);
                  return (
                    <td key={c.key} className={`py-1.5 text-right ${neg ? "text-negative" : ""}`}>
                      {v === null ? "--" : `${c.suffix === "%" && v > 0 && c.key !== "atrPct" ? "+" : ""}${v.toFixed(c.digits ?? 2)}${c.suffix ?? ""}`}
                    </td>
                  );
                })}
                <td className={`py-1.5 text-right ${x.score < 0 ? "text-negative" : ""}`}>
                  {x.score > 0 ? "+" : ""}
                  {x.score}
                </td>
                <td className="max-w-72 truncate py-1.5 pl-3 font-sans text-xs text-secondary">
                  {x.r.signals.map((s) => s.label).join(" · ") || "--"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
