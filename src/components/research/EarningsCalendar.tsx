import Link from "next/link";
import type { UpcomingEarnings } from "@/lib/data/research";
import { fixed, sessionLabel, shortDay } from "./format";

export function EarningsCalendar({ rows, source, limit = 12 }: { rows: UpcomingEarnings[]; source: string; limit?: number }) {
  if (!rows.length) return <p className="text-sm text-secondary">None of the tracked stocks report in the next 30 days.</p>;
  return (
    <div className="flex flex-col gap-2">
      <table className="numeric-data w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-border">
            <th className="label py-1.5 text-left font-medium">Date</th>
            <th className="label py-1.5 text-left font-medium">Symbol</th>
            <th className="label hidden py-1.5 text-left font-medium sm:table-cell">When</th>
            <th className="label py-1.5 text-right font-medium">EPS est.</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((r) => (
            <tr key={`${r.symbol}-${r.date}`} className="border-b border-border/60">
              <td className="py-1.5 text-secondary">{shortDay(r.date)}</td>
              <td className="py-1.5">
                <Link href={`/markets/${encodeURIComponent(r.symbol)}`} className="ticker hover:underline">
                  {r.symbol}
                </Link>
              </td>
              <td className="hidden py-1.5 font-sans text-xs text-secondary sm:table-cell">{sessionLabel(r.time) || "--"}</td>
              <td className="py-1.5 text-right">{fixed(r.epsEstimate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="label">Source · {source}</p>
    </div>
  );
}
