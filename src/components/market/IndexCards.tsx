"use client";

import Link from "next/link";
import { DotLine } from "@/components/matrix";
import type { Quote } from "@/lib/data/types";
import { useLiveQuotes } from "@/lib/useLiveQuotes";

/** US index performance through their ETFs (SPY, QQQ, IWM, DIA). */
export function IndexCards({ quotes: initial }: { quotes: (Quote & { index: string })[] }) {
  const quotes = useLiveQuotes(initial);
  return (
    <div className="grid grid-cols-2 gap-[var(--grid-gap)] xl:grid-cols-4">
      {quotes.map((q) => {
        const index = q.index;
        const neg = q.changePct < 0;
        return (
          <Link key={q.symbol} href={`/markets/${encodeURIComponent(q.symbol)}`} className="panel flex flex-col gap-2 hover:bg-elevated">
            <div className="flex items-baseline justify-between">
              <span className="label">{index}</span>
              <span className={`ticker text-xs ${q.source === "sample" ? "text-signal" : "text-secondary"}`} title={q.source === "sample" ? "Live feed unavailable, sample value" : undefined}>
                {q.source === "sample" ? "SAMPLE" : q.symbol}
              </span>
            </div>
            <span className="display-metric text-[clamp(1.4rem,3vw,1.9rem)]">{q.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            <span className={`numeric-data text-xs ${neg ? "text-negative" : "text-positive"}`}>
              {neg ? "▼" : "▲"} {q.change >= 0 ? "+" : ""}
              {q.change.toFixed(2)} ({q.changePct >= 0 ? "+" : ""}
              {q.changePct.toFixed(2)}%)
            </span>
            <DotLine data={q.intraday.filter((_, i) => i % 2 === 0)} height={32} color={neg ? "var(--negative)" : "var(--positive)"} />
          </Link>
        );
      })}
    </div>
  );
}
