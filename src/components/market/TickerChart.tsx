"use client";

import { useMemo, useState } from "react";
import { CandleChart } from "@/components/charts/CandleChart";
import type { Candle } from "@/lib/data/types";

const RANGES = [
  { id: "1M", tf: "1D", bars: 22 },
  { id: "3M", tf: "1D", bars: 64 },
  { id: "6M", tf: "1D", bars: 128 },
  { id: "1Y", tf: "1D", bars: 260 },
  { id: "5Y", tf: "1W", bars: 260 },
] as const;

export function TickerChart({ daily, weekly }: { daily: Candle[]; weekly: Candle[] }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("6M");
  const [sma, setSma] = useState(true);
  const r = RANGES.find((x) => x.id === range)!;
  const candles = useMemo(() => (r.tf === "1D" ? daily : weekly).slice(-r.bars), [r, daily, weekly]);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-px">
        {RANGES.map((x) => (
          <button
            key={x.id}
            onClick={() => setRange(x.id)}
            aria-pressed={range === x.id}
            className={`numeric-data h-7 cursor-pointer border px-3 text-xs ${range === x.id ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-background text-secondary hover:text-primary"}`}
          >
            {x.id}
          </button>
        ))}
        <button
          onClick={() => setSma((v) => !v)}
          aria-pressed={sma}
          className={`numeric-data ml-3 h-7 cursor-pointer border px-3 text-xs ${sma ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-background text-secondary hover:text-primary"}`}
        >
          SMA 20 / 50
        </button>
      </div>
      <CandleChart candles={candles} showSma={sma} height={440} />
    </div>
  );
}
