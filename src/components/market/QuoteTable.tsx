"use client";

import Link from "next/link";
import { DotLine } from "@/components/matrix";
import type { Quote } from "@/lib/data/types";
import { useLiveQuotes } from "@/lib/useLiveQuotes";

/** Terminal-style live quote table (spec section 8). */
export function QuoteTable({ quotes: initial, showName = false, compact = false }: { quotes: Quote[]; showName?: boolean; compact?: boolean }) {
  const quotes = useLiveQuotes(initial);
  return (
    <table className="numeric-data w-full border-collapse text-[13px]">
      <thead>
        <tr className="border-b border-border">
          <th className="label py-1.5 text-left font-medium">Symbol</th>
          {showName && <th className="label hidden py-1.5 text-left font-medium lg:table-cell">Name</th>}
          <th className="label py-1.5 text-right font-medium">Last</th>
          {!compact && <th className="label hidden py-1.5 text-right font-medium sm:table-cell">Trend</th>}
          <th className="label py-1.5 text-right font-medium">Chg %</th>
        </tr>
      </thead>
      <tbody>
        {quotes.map((q) => (
          <tr key={q.symbol} className="border-b border-border/60 hover:bg-elevated">
            <td className="py-1.5">
              <Link href={`/markets/${encodeURIComponent(q.symbol)}`} className="ticker hover:underline">
                {q.symbol}
              </Link>
            </td>
            {showName && <td className="hidden max-w-40 truncate py-1.5 font-sans text-secondary lg:table-cell">{q.name}</td>}
            <td className="py-1.5 text-right">{q.price.toFixed(2)}</td>
            {!compact && (
              <td className="hidden w-24 py-1.5 pl-3 sm:table-cell">
                <DotLine data={q.intraday.filter((_, i) => i % 3 === 0)} height={14} color={q.changePct < 0 ? "var(--negative)" : "var(--positive)"} />
              </td>
            )}
            <td className={`py-1.5 text-right ${q.changePct < 0 ? "text-negative" : "text-positive"}`}>
              {q.changePct >= 0 ? "+" : ""}
              {q.changePct.toFixed(2)}%
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
