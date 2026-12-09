import Link from "next/link";
import { Suspense } from "react";
import { getEarningsCalendar, getMarketNews, researchSources } from "@/lib/data/research";
import { getSignalScan } from "@/lib/data";
import { EarningsCalendar } from "@/components/research/EarningsCalendar";
import { NewsList } from "@/components/research/NewsList";
import { DotLine, Gauge, Metric, NotAvailable, Panel, PnlBars } from "@/components/matrix";
import type { FundSnapshot } from "@/lib/data";
import { Heatmap } from "@/components/charts/Heatmap";
import { IndexCards } from "@/components/market/IndexCards";
import { QuoteTable } from "@/components/market/QuoteTable";
import { StrategyStatusTag } from "@/components/strategy/StatusTag";
import { getAlerts, getAllStrategyDetails, getFund, getInvestors, getHeatmap, getIndices, getQuotes, getWatchlist } from "@/lib/data";
import { compactUsd, computeMetrics, pct, usd, type StrategyMetrics } from "@/lib/metrics";

export default async function OverviewPage() {
  const [fund, investors, details, indices, watchlist, energy, heatmap, alerts] = await Promise.all([
    getFund(),
    getInvestors(),
    getAllStrategyDetails(),
    getIndices(),
    getWatchlist(),
    getQuotes(["CL=F", "BZ=F", "NG=F", "USO", "XOM", "CVX"]),
    getHeatmap(),
    getAlerts(),
  ]);
  const strategies = details.map((d) => ({ ...d, m: computeMetrics(d.equity, d.trades) }));
  const live = strategies.filter((s) => s.strategy.status === "live");

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      {fund ? (
        <FundPanels fund={fund} investors={investors.length} />
      ) : (
        <>
          <Panel title="Fund equity" className="col-span-12 md:col-span-6 xl:col-span-4">
            <NotAvailable what="Fund data comes from the Depth1.0 backend." />
          </Panel>
          <Panel title="Daily P&L · 30 days" className="col-span-12 md:col-span-6 xl:col-span-4">
            <NotAvailable what="Daily P&L comes from the Depth1.0 backend." />
          </Panel>
        </>
      )}

      <Panel title="Strategy health" className="col-span-12 xl:col-span-4">
        {live.length ? <StrategyHealth live={live} /> : <NotAvailable what="Strategy results come from the Depth1.0 backend." />}
      </Panel>

      <div className="col-span-12">
        <IndexCards quotes={indices} />
      </div>

      <Panel title="Strategies" meta={<Link href="/strategies" className="label hover:text-primary">All →</Link>} className="col-span-12 xl:col-span-8 overflow-x-auto">
        <table className="numeric-data w-full min-w-[620px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              {["Strategy", "Status", "Day", "MTD", "YTD", "Sharpe", "Equity"].map((h, i) => (
                <th key={h} className={`label py-1.5 font-medium ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!strategies.length && (
              <tr>
                <td colSpan={7} className="py-3 font-sans text-secondary">N/A · strategy results come from the Depth1.0 backend.</td>
              </tr>
            )}
            {strategies.map(({ strategy: s, m, equity }) => (
              <tr key={s.id} className="border-b border-border/60 hover:bg-elevated">
                <td className="py-1.5">
                  <Link href={`/strategies/${s.id}`} className="hover:underline">
                    <span className="ticker">{s.code}</span> <span className="font-sans text-xs text-secondary">{s.name}</span>
                  </Link>
                </td>
                <td className="py-1.5"><StrategyStatusTag status={s.status} /></td>
                {[m.dayReturn, m.mtdReturn, m.ytdReturn].map((v, i) => (
                  <td key={i} className={`py-1.5 text-right ${v < 0 ? "text-negative" : "text-positive"}`}>{pct(v)}</td>
                ))}
                <td className="py-1.5 text-right">{m.sharpe.toFixed(2)}</td>
                <td className="w-24 py-1.5 pl-3">
                  <DotLine data={equity.slice(-60).map((p) => p.equity)} height={14} color={m.mtdReturn < 0 ? "var(--negative)" : "var(--positive)"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="Watchlist" meta={<Link href="/markets" className="label hover:text-primary">Markets →</Link>} className="col-span-12 xl:col-span-4">
        <QuoteTable quotes={watchlist.slice(0, 8)} compact />
      </Panel>

      <Panel title="S&P 500 heat map" meta={<Link href="/markets" className="label hover:text-primary">Expand →</Link>} className="col-span-12 xl:col-span-6">
        <Heatmap stocks={heatmap} width={1000} height={520} />
      </Panel>

      <Panel title="Energy · oil and gas" meta={<Link href="/shipping" className="label hover:text-primary">Tanker globe →</Link>} className="col-span-12 md:col-span-6 xl:col-span-3">
        <QuoteTable quotes={energy} compact />
      </Panel>

      <Panel title="Alerts" meta={<Link href="/alerts" className="label hover:text-primary">All →</Link>} className="col-span-12 md:col-span-6 xl:col-span-3">
        {!alerts.events.length && <NotAvailable what="Alerts come from the Depth1.0 backend." />}
        <ol className="log flex flex-col gap-2">
          {alerts.events.slice(0, 5).map((e) => (
            <li key={e.id} className="flex flex-col">
              <span className="text-secondary">{e.time.slice(5, 16).replace("T", " ")}</span>
              <span className={e.critical ? "text-signal" : ""}>{e.message}</span>
            </li>
          ))}
        </ol>
        {fund && <span className="numeric-data mt-auto text-[11px] text-secondary">ALLOCATED {compactUsd(fund.allocation.reduce((s, a) => s + a.amount, 0))}</span>}
      </Panel>

      <Panel title="Signals · strongest and weakest" meta={<Link href="/signals" className="label hover:text-primary">Scanner →</Link>} className="col-span-12">
        <Suspense fallback={<p className="label">Loading</p>}>
          <SignalSummary />
        </Suspense>
      </Panel>

      <Panel title="Market headlines" meta={<Link href="/markets" className="label hover:text-primary">More →</Link>} className="col-span-12 xl:col-span-8">
        <Suspense fallback={<p className="label">Loading</p>}>
          <Headlines />
        </Suspense>
      </Panel>

      <Panel title="Earnings · tracked stocks" className="col-span-12 xl:col-span-4">
        <Suspense fallback={<p className="label">Loading</p>}>
          <UpcomingEarnings />
        </Suspense>
      </Panel>
    </div>
  );
}

function FundPanels({ fund, investors }: { fund: FundSnapshot; investors: number }) {
  const nav = fund.nav;
  const last = nav[nav.length - 1].nav;
  const prev = nav[nav.length - 2]?.nav ?? last;
  const dayPnl = (last - prev) * fund.units;
  const mtdBase = [...nav].reverse().find((p) => p.date < `${nav[nav.length - 1].date.slice(0, 7)}-01`)?.nav ?? nav[0].nav;
  const daily = nav.slice(-31).map((p, i, a) => (i ? (p.nav - a[i - 1].nav) * fund.units : 0)).slice(1);
  return (
    <>
      <Panel title="Fund equity" className="col-span-12 md:col-span-6 xl:col-span-4">
        <Metric label="AUM" value={usd(fund.aum)} change={(last / prev - 1) * 100} size="lg" />
        <DotLine data={nav.filter((_, i) => i % 4 === 0).map((p) => p.nav)} height={48} area />
        <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
          <Metric label="NAV / unit" value={last.toFixed(2)} />
          <Metric label="MTD" value={pct(last / mtdBase - 1, 1)} />
          <Metric label="Investors" value={String(investors).padStart(2, "0")} />
        </div>
      </Panel>
      <Panel title="Daily P&L · 30 days" className="col-span-12 md:col-span-6 xl:col-span-4">
        <Metric label="Today" value={`${dayPnl >= 0 ? "+" : "-"}${usd(Math.abs(dayPnl))}`} change={(last / prev - 1) * 100} />
        <PnlBars data={daily} />
      </Panel>
    </>
  );
}

function StrategyHealth({ live }: { live: { strategy: { code: string }; m: StrategyMetrics }[] }) {
  const best = [...live].sort((a, b) => b.m.dayReturn - a.m.dayReturn)[0];
  const worst = [...live].sort((a, b) => a.m.dayReturn - b.m.dayReturn)[0];
  const winRate = live.reduce((s, x) => s + x.m.winRate, 0) / live.length;
  const worstDd = Math.min(...live.map((s) => s.m.maxDrawdown));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 border-b border-border pb-3">
        <Metric label={`Best today · ${best.strategy.code}`} value={pct(best.m.dayReturn)} />
        <Metric label={`Worst today · ${worst.strategy.code}`} value={pct(worst.m.dayReturn)} />
      </div>
      <Gauge label="Avg win rate · live strategies" value={winRate * 100} />
      <Gauge label="Worst drawdown vs 10% limit" value={(Math.abs(worstDd) / 0.1) * 100} critical={Math.abs(worstDd) > 0.08} />
    </>
  );
}

async function Headlines() {
  const { items, source } = await getMarketNews();
  return <NewsList items={items} source={source || "--"} limit={6} empty="No headlines available right now." />;
}

async function UpcomingEarnings() {
  const { finnhub, alphaVantage } = researchSources();
  if (!finnhub && !alphaVantage) return <p className="text-sm text-secondary">Add a free FINNHUB_API_KEY in Vercel to show upcoming earnings.</p>;
  const { rows, source } = await getEarningsCalendar();
  if (!source) return <p className="text-sm text-secondary">The earnings calendar is unavailable right now.</p>;
  return <EarningsCalendar rows={rows} source={source} limit={6} />;
}

async function SignalSummary() {
  const rows = await getSignalScan();
  if (!rows.length) return <p className="text-sm text-secondary">Signals are unavailable right now.</p>;
  const up = rows.filter((r) => r.snapshot.trend === "up").length;
  const fresh = rows.flatMap((r) => r.signals.filter((s) => s.barsAgo === 0 && s.bias !== "neutral").map((s) => ({ ...s, symbol: r.symbol })));
  const list = (items: typeof rows) => (
    <ul className="numeric-data flex flex-col text-[13px]">
      {items.map((r) => (
        <li key={r.symbol} className="flex items-center justify-between gap-2 border-b border-border/60 py-1.5">
          <Link href={`/markets/${encodeURIComponent(r.symbol)}`} className="ticker hover:underline">
            {r.symbol}
          </Link>
          <span className="truncate font-sans text-[11px] text-secondary">{r.signals[0]?.label ?? (r.snapshot.trend === "up" ? "Uptrend" : r.snapshot.trend === "down" ? "Downtrend" : "")}</span>
          <span className={r.score < 0 ? "text-negative" : ""}>{r.score > 0 ? `+${r.score}` : r.score}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="grid grid-cols-1 gap-[var(--grid-gap)] md:grid-cols-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="label">In uptrend</span>
          <span className="display-metric text-3xl">
            {up}/{rows.length}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="label">New signals today</span>
          <span className="display-metric text-3xl">{fresh.length}</span>
        </div>
      </div>
      <div>
        <span className="label">Most bullish</span>
        {list(rows.slice(0, 5))}
      </div>
      <div>
        <span className="label">Most bearish</span>
        {list([...rows].reverse().slice(0, 5))}
      </div>
      <div>
        <span className="label">Today</span>
        <ul className="flex flex-col text-[13px]">
          {fresh.slice(0, 5).map((s) => (
            <li key={`${s.symbol}-${s.kind}`} className="flex items-center gap-2 border-b border-border/60 py-1.5">
              <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${s.bias === "bear" ? "bg-signal" : "bg-primary"}`} />
              <span className="ticker w-12 shrink-0">{s.symbol}</span>
              <span className="truncate text-secondary">{s.label}</span>
            </li>
          ))}
          {!fresh.length && <li className="py-1.5 text-secondary">No new signals today.</li>}
        </ul>
      </div>
    </div>
  );
}
