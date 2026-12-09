import Link from "next/link";
import { DotLine, NotAvailable, Panel } from "@/components/matrix";
import { CorrelationMatrix } from "@/components/charts/svg";
import { EquityChart } from "@/components/charts/EquityChart";
import { StrategyStatusTag } from "@/components/strategy/StatusTag";
import { getAllStrategyDetails } from "@/lib/data";
import { computeMetrics, correlation, dailyReturns, pct, usd } from "@/lib/metrics";

export const metadata = { title: "Depth1.0 · Strategies" };

export default async function StrategiesPage() {
  const details = await getAllStrategyDetails();
  if (!details.length)
    return (
      <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
        <h1 className="label col-span-12 text-primary!">Strategies</h1>
        {["Scoreboard", "Cumulative return", "Correlation of daily returns"].map((t) => (
          <Panel key={t} title={t} className="col-span-12 lg:col-span-4">
            <NotAvailable what="Strategy results will appear once the Depth1.0 backend is connected." />
          </Panel>
        ))}
      </div>
    );
  const rows = details.map((d) => ({ ...d, m: computeMetrics(d.equity, d.trades) }));
  const rets = rows.map((r) => dailyReturns(r.equity.map((p) => p.equity)));
  const matrix = rets.map((a) => rets.map((b) => correlation(a, b)));
  // Common window for the comparison chart: percent return since the latest start date.
  const start = rows.reduce((d, r) => (r.equity[0].date > d ? r.equity[0].date : d), "");
  const comparison = rows.map((r, i) => {
    const pts = r.equity.filter((p) => p.date >= start);
    const base = pts[0].equity;
    return { label: r.strategy.code, style: (i === 0 ? "solid" : i % 2 ? "dashed" : "dotted") as "solid" | "dashed" | "dotted", data: pts.map((p) => ({ date: p.date, value: (p.equity / base - 1) * 100 })) };
  });

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <h1 className="label col-span-12 text-primary!">Strategies · {rows.length} total</h1>

      <Panel title="Scoreboard" className="col-span-12 overflow-x-auto">
        <table className="numeric-data w-full min-w-[860px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              {["Strategy", "Status", "Allocated", "Day", "MTD", "YTD", "Total", "Sharpe", "Max DD", "Win rate", "Equity"].map((h, i) => (
                <th key={h} className={`label py-1.5 font-medium ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ strategy: s, m, equity }) => (
              <tr key={s.id} className="border-b border-border/60 hover:bg-elevated">
                <td className="py-2">
                  <Link href={`/strategies/${s.id}`} className="flex flex-col hover:underline">
                    <span className="ticker">STRATEGY {s.code}</span>
                    <span className="max-w-64 truncate font-sans text-xs text-secondary">{s.name}</span>
                  </Link>
                </td>
                <td className="py-2"><StrategyStatusTag status={s.status} /></td>
                <td className="py-2 text-right">{usd(s.allocation)}</td>
                {[m.dayReturn, m.mtdReturn, m.ytdReturn, m.totalReturn].map((v, i) => (
                  <td key={i} className={`py-2 text-right ${v < 0 ? "text-negative" : "text-positive"}`}>{pct(v)}</td>
                ))}
                <td className="py-2 text-right">{m.sharpe.toFixed(2)}</td>
                <td className="py-2 text-right text-negative">{pct(m.maxDrawdown)}</td>
                <td className="py-2 text-right">{(m.winRate * 100).toFixed(1)}%</td>
                <td className="w-28 py-2 pl-3">
                  <DotLine data={equity.filter((_, i) => i % 6 === 0).map((p) => p.equity)} height={18} color={m.totalReturn < 0 ? "var(--negative)" : "var(--positive)"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title={`Cumulative return since ${start}`} className="col-span-12 xl:col-span-8">
        <EquityChart series={comparison} percent height={340} />
      </Panel>

      <Panel title="Correlation of daily returns" className="col-span-12 xl:col-span-4">
        <CorrelationMatrix labels={rows.map((r) => r.strategy.code)} matrix={matrix} />
        <p className="text-[11px] text-secondary">Low correlation between live strategies means they diversify each other.</p>
      </Panel>
    </div>
  );
}
