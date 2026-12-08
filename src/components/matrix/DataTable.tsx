import { DotLine } from "./DotLine";
import { formatSigned } from "@/lib/theme";

export type PositionRow = { symbol: string; qty: number; price: number; pnl: number; trend?: number[] };

/** Terminal-style table: compact rows, uppercase headings, right-aligned mono numbers, horizontal rules only. */
export function PositionsTable({ rows }: { rows: PositionRow[] }) {
  return (
    <table className="numeric-data w-full border-collapse text-[13px]">
      <thead>
        <tr className="border-b border-border">
          {["Symbol", "Qty", "Price", "Trend", "P&L"].map((h, i) => (
            <th key={h} className={`label py-1.5 font-medium ${i === 0 ? "text-left" : "text-right"}`}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.symbol} className="border-b border-border/60 hover:bg-elevated">
            <td className="ticker py-1.5 text-left">{r.symbol}</td>
            <td className="py-1.5 text-right">{String(r.qty).padStart(2, "0")}</td>
            <td className="py-1.5 text-right">{r.price.toFixed(2)}</td>
            <td className="w-20 py-1.5 pl-3">
              {r.trend && <DotLine data={r.trend} height={14} color={r.pnl < 0 ? "var(--negative)" : "var(--positive)"} />}
            </td>
            <td className={`py-1.5 text-right ${r.pnl < 0 ? "text-negative" : "text-positive"}`}>{formatSigned(r.pnl)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
