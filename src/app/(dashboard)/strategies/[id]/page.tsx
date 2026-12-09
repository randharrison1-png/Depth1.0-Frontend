import Link from "next/link";
import { Suspense } from "react";
import { Gauge, Metric, NotAvailable, Panel } from "@/components/matrix";
import { DrawdownChart, Histogram, MonthlyReturns } from "@/components/charts/svg";
import { EquityChart } from "@/components/charts/EquityChart";
import { StrategyStatusTag } from "@/components/strategy/StatusTag";
import { getStrategyDetail } from "@/lib/data";
import { computeMetrics, dailyReturns, drawdownSeries, monthlyReturns, pct, rollingSharpe, usd } from "@/lib/metrics";

export default function StrategyPage({ params }: PageProps<"/strategies/[id]">) {
  return (
    <Suspense fallback={<p className="label p-4">Loading</p>}>
      <StrategyView params={params} />
    </Suspense>
  );
}

async function StrategyView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getStrategyDetail(id);
  if (!detail)
    return (
      <div className="p-[var(--grid-gap)]">
        <Panel title={`Strategy ${id}`}>
          <NotAvailable what="Strategy data will appear once the Depth1.0 backend is connected." />
        </Panel>
      </div>
    );
  const { strategy: s, equity, trades, positions, log } = detail;
  const m = computeMetrics(equity, trades);
  const values = equity.map((p) => p.equity);
  const rets = dailyReturns(values);
  const dd = drawdownSeries(values);
  const rs = rollingSharpe(rets);
  const closed = trades.filter((t) => t.pnl !== null);

  const kpis: [string, string, boolean?][] = [
    ["CAGR", pct(m.cagr), m.cagr < 0],
    ["Volatility", pct(m.volatility).replace("+", "")],
    ["Sharpe", m.sharpe.toFixed(2), m.sharpe < 0],
    ["Sortino", m.sortino.toFixed(2), m.sortino < 0],
    ["Calmar", m.calmar.toFixed(2), m.calmar < 0],
    ["Max drawdown", pct(m.maxDrawdown), true],
    ["Profit factor", m.profitFactor.toFixed(2), m.profitFactor < 1],
    ["Total trades", String(m.totalTrades)],
    ["Avg win", usd(m.avgWin)],
    ["Avg loss", usd(m.avgLoss), true],
  ];

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <div className="col-span-12 flex items-center gap-2 text-xs">
        <Link href="/strategies" className="label hover:text-primary">Strategies</Link>
        <span className="text-inactive">/</span>
        <span className="ticker">{s.code}</span>
      </div>

      <Panel title={`Strategy ${s.code}`} meta={<StrategyStatusTag status={s.status} />} className="col-span-12 xl:col-span-4">
        <p className="text-sm font-medium uppercase tracking-[0.04em]">{s.name}</p>
        <p className="text-xs text-secondary">{s.description}</p>
        <Metric label="Total return" value={pct(m.totalReturn)} size="lg" />
        <div className="grid grid-cols-3 gap-3 border-y border-border py-3">
          <Metric label="Day" value={pct(m.dayReturn)} />
          <Metric label="MTD" value={pct(m.mtdReturn)} />
          <Metric label="YTD" value={pct(m.ytdReturn)} />
        </div>
        <Gauge label="Win rate" value={m.winRate * 100} segments={30} />
        <dl className="numeric-data grid grid-cols-2 gap-x-4 text-[13px]">
          <div className="flex justify-between border-b border-border/60 py-1"><dt className="label">Allocated</dt><dd>{usd(s.allocation)}</dd></div>
          <div className="flex justify-between border-b border-border/60 py-1"><dt className="label">Since</dt><dd>{s.startDate}</dd></div>
          <div className="flex justify-between border-b border-border/60 py-1"><dt className="label">Benchmark</dt><dd>{s.benchmark}</dd></div>
          <div className="flex justify-between border-b border-border/60 py-1"><dt className="label">Open pos.</dt><dd>{positions.length}</dd></div>
        </dl>
      </Panel>

      <Panel title={`Equity vs ${s.benchmark}`} className="col-span-12 xl:col-span-8">
        <EquityChart
          height={300}
          series={[
            { label: s.code, data: equity.map((p) => ({ date: p.date, value: p.equity })) },
            { label: s.benchmark, style: "dashed", data: equity.map((p) => ({ date: p.date, value: p.benchmark })) },
          ]}
        />
        <div className="border-t border-border pt-2">
          <span className="label">Drawdown · dashed line = 10% risk limit</span>
          <DrawdownChart values={dd} threshold={-0.1} height={90} />
        </div>
      </Panel>

      <Panel title="Risk and return" className="col-span-12 lg:col-span-4">
        <dl className="numeric-data grid grid-cols-1 text-[13px]">
          {kpis.map(([k, v, neg]) => (
            <div key={k} className="flex justify-between border-b border-border/60 py-1.5">
              <dt className="label">{k}</dt>
              <dd className={neg ? "text-negative" : ""}>{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title="Monthly returns %" className="col-span-12 lg:col-span-8">
        <MonthlyReturns data={monthlyReturns(equity)} />
      </Panel>

      <Panel title="Daily return distribution" className="col-span-12 md:col-span-6">
        <Histogram values={rets} />
      </Panel>

      <Panel title="Rolling Sharpe · 63 days" className="col-span-12 md:col-span-6">
        <EquityChart height={140} series={[{ label: "Sharpe", data: rs.flatMap((v, i) => (v === null ? [] : [{ date: equity[i + 1].date, value: v }])) }]} />
      </Panel>

      <Panel title="Open positions" className="col-span-12 lg:col-span-6">
        {positions.length ? (
          <table className="numeric-data w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-border">
                {["Symbol", "Qty", "Avg", "Last", "P&L"].map((h, i) => (
                  <th key={h} className={`label py-1.5 font-medium ${i ? "text-right" : "text-left"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => (
                <tr key={p.symbol} className="border-b border-border/60">
                  <td className="ticker py-1.5">{p.symbol}</td>
                  <td className="py-1.5 text-right">{p.qty}</td>
                  <td className="py-1.5 text-right">{p.avgPrice.toFixed(2)}</td>
                  <td className="py-1.5 text-right">{p.price.toFixed(2)}</td>
                  <td className={`py-1.5 text-right ${p.pnl < 0 ? "text-negative" : "text-positive"}`}>{p.pnl >= 0 ? "+" : ""}{p.pnl.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-secondary">No open positions.</p>
        )}
      </Panel>

      <Panel title="Execution log" className="col-span-12 lg:col-span-6">
        <ol className="log flex flex-col gap-1">
          {log.map((l, i) => (
            <li key={i} className="flex gap-4">
              <span className="text-secondary">{l.time}</span>
              <span className={l.level === "info" ? "" : "text-signal"}>{l.message}</span>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title={`Trade log · last ${Math.min(trades.length, 40)} of ${trades.length}`} className="col-span-12 overflow-x-auto">
        <table className="numeric-data w-full min-w-[720px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              {["Entry", "Exit", "Symbol", "Side", "Qty", "Entry px", "Exit px", "P&L"].map((h, i) => (
                <th key={h} className={`label py-1.5 font-medium ${i < 4 ? "text-left" : "text-right"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trades.slice(0, 40).map((t) => (
              <tr key={t.id} className="border-b border-border/60 hover:bg-elevated">
                <td className="py-1.5 text-secondary">{t.entryTime.slice(0, 16).replace("T", " ")}</td>
                <td className="py-1.5 text-secondary">{t.exitTime ? t.exitTime.slice(0, 16).replace("T", " ") : "OPEN"}</td>
                <td className="ticker py-1.5">{t.symbol}</td>
                <td className="py-1.5 uppercase">{t.side}</td>
                <td className="py-1.5 text-right">{t.qty}</td>
                <td className="py-1.5 text-right">{t.entryPrice.toFixed(2)}</td>
                <td className="py-1.5 text-right">{t.exitPrice?.toFixed(2) ?? "--"}</td>
                <td className={`py-1.5 text-right ${(t.pnl ?? 0) < 0 ? "text-negative" : "text-positive"}`}>
                  {t.pnl === null ? "--" : `${t.pnl >= 0 ? "+" : ""}${t.pnl.toFixed(2)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-secondary">{closed.length} closed trades.</p>
      </Panel>
    </div>
  );
}
