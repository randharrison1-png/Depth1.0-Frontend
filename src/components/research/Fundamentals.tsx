import type { EarningsQuarter, Fundamentals } from "@/lib/data/research";
import { compactUsd } from "@/lib/metrics";
import { fixed, sessionLabel, signed, tone } from "./format";

export function FundamentalsTable({ data, price }: { data: Fundamentals; price: number }) {
  const upside = data.targetPrice ? (data.targetPrice / price - 1) * 100 : null;
  const rows: [string, string, string?][] = [
    ["Market cap", data.marketCap ? compactUsd(data.marketCap) : "--"],
    ["P/E (TTM)", fixed(data.pe)],
    ["Forward P/E", fixed(data.forwardPe)],
    ["PEG", fixed(data.peg)],
    ["EPS (TTM)", fixed(data.eps)],
    ["Dividend yield", fixed(data.dividendYield, 2, "%")],
    ["Ex-dividend", data.exDividendDate ?? "--"],
    ["Profit margin", fixed(data.profitMargin, 1, "%"), tone(data.profitMargin)],
    ["Return on equity", fixed(data.roe, 1, "%"), tone(data.roe)],
    ["Revenue growth YoY", signed(data.revenueGrowth), tone(data.revenueGrowth)],
    ["Price / book", fixed(data.priceToBook)],
    ["Price / sales", fixed(data.priceToSales)],
    ["Beta", fixed(data.beta)],
    ["Analyst target", data.targetPrice ? `${data.targetPrice.toFixed(2)} (${signed(upside)})` : "--", tone(upside)],
  ];
  return (
    <div className="flex flex-col gap-3">
      {data.industry && <span className="text-xs text-secondary">{data.industry}</span>}
      <dl className="numeric-data grid grid-cols-1 gap-x-6 text-[13px] sm:grid-cols-2">
        {rows.map(([k, v, cls]) => (
          <div key={k} className="flex justify-between border-b border-border/60 py-1.5">
            <dt className="label">{k}</dt>
            <dd className={cls}>{v}</dd>
          </div>
        ))}
      </dl>
      {data.description && <p className="line-clamp-4 text-xs text-secondary">{data.description}</p>}
      <p className="label">Source · {data.source} · refreshed daily</p>
    </div>
  );
}

/** Reported vs estimated EPS, newest first, with a bar for the surprise. */
export function EarningsHistory({ quarters, source }: { quarters: EarningsQuarter[]; source: string }) {
  const maxAbs = Math.max(1, ...quarters.map((q) => Math.abs(q.surprisePct ?? 0)));
  return (
    <div className="flex flex-col gap-2">
      <table className="numeric-data w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-border">
            <th className="label py-1.5 text-left font-medium">Quarter</th>
            <th className="label hidden py-1.5 text-left font-medium sm:table-cell">Reported</th>
            <th className="label py-1.5 text-right font-medium">EPS</th>
            <th className="label py-1.5 text-right font-medium">Est.</th>
            <th className="label py-1.5 text-right font-medium">Surprise</th>
            <th className="label hidden w-24 py-1.5 font-medium md:table-cell" />
          </tr>
        </thead>
        <tbody>
          {quarters.map((q) => (
            <tr key={q.period} className="border-b border-border/60">
              <td className="py-1.5">{q.period}</td>
              <td className="hidden py-1.5 text-secondary sm:table-cell">
                {q.reported ?? "--"} {sessionLabel(q.time) && <span className="text-inactive">· {sessionLabel(q.time)}</span>}
              </td>
              <td className="py-1.5 text-right">{fixed(q.actual)}</td>
              <td className="py-1.5 text-right text-secondary">{fixed(q.estimate)}</td>
              <td className={`py-1.5 text-right ${tone(q.surprisePct)}`}>{signed(q.surprisePct)}</td>
              <td className="hidden py-1.5 pl-3 md:table-cell">
                <div className="relative h-2 w-full bg-border/40">
                  {q.surprisePct !== null && (
                    <div
                      className={`absolute top-0 h-2 ${q.surprisePct < 0 ? "right-1/2 bg-signal" : "left-1/2 bg-primary"}`}
                      style={{ width: `${(Math.abs(q.surprisePct) / maxAbs) * 50}%` }}
                    />
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="label">Source · {source} · refreshed daily</p>
    </div>
  );
}
