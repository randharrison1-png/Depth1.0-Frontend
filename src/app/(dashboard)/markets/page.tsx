import { Panel } from "@/components/matrix";
import { Heatmap, HeatmapLegend } from "@/components/charts/Heatmap";
import { IndexCards } from "@/components/market/IndexCards";
import { QuoteTable } from "@/components/market/QuoteTable";
import { WorldMarkets } from "@/components/market/WorldMarkets";
import { SymbolSearch } from "@/components/market/SymbolSearch";
import { Suspense } from "react";
import { getHeatmap, getIndices, getMacro, getWatchlist, getWorldMarkets, knownSymbols } from "@/lib/data";
import { getEarningsCalendar, getEconomy, getMarketNews, researchSources } from "@/lib/data/research";
import { EarningsCalendar } from "@/components/research/EarningsCalendar";
import { EconomyStats } from "@/components/research/Economy";
import { KeyNeeded } from "@/components/research/KeyNeeded";
import { NewsList } from "@/components/research/NewsList";
import { marketSource } from "@/lib/market";

export const metadata = { title: "Depth1.0 · Markets" };

export default async function MarketsPage() {
  const [indices, heatmap, world, watchlist, macro] = await Promise.all([
    getIndices(),
    getHeatmap(),
    getWorldMarkets(),
    getWatchlist(),
    getMacro(),
  ]);
  const sorted = [...heatmap].sort((a, b) => b.changePct - a.changePct);
  const gainers = sorted.slice(0, 5);
  const losers = sorted.slice(-5).reverse();

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-2">
        <h1 className="label text-primary!">
          Markets · US equities ·{" "}
          {indices.every((q) => q.source === "live") ? `Live · ${marketSource()}` : <span className="text-signal">Live feed unavailable, showing sample prices</span>}
        </h1>
        <SymbolSearch symbols={knownSymbols()} />
      </div>

      <div className="col-span-12">
        <IndexCards quotes={indices} />
      </div>

      <Panel title="S&P 500 heat map · sized by market cap" meta={<HeatmapLegend />} className="col-span-12 xl:col-span-9">
        <Heatmap stocks={heatmap} />
        <p className="text-[11px] text-secondary">Daily change refreshes every minute. Tile size is approximate market cap. Click a tile for the ticker page.</p>
      </Panel>

      <div className="col-span-12 flex flex-col gap-[var(--grid-gap)] xl:col-span-3">
        <Panel title="Top gainers">
          <MoverList rows={gainers} />
        </Panel>
        <Panel title="Top losers">
          <MoverList rows={losers} />
        </Panel>
      </div>

      <Panel title="World markets" className="col-span-12 xl:col-span-8">
        <WorldMarkets markets={world} />
      </Panel>

      <Panel title="Rates · volatility · commodities · FX" className="col-span-12 xl:col-span-4">
        <div className="flex flex-col gap-3">
          {macro.map((g) => (
            <div key={g.group} className="flex flex-col gap-1">
              <span className="label text-primary!">{g.group}</span>
              <QuoteTable quotes={g.quotes} showName compact />
            </div>
          ))}
        </div>
        <p className="text-[11px] text-secondary">Yields in percent. Futures are front-month. Source · Yahoo Finance.</p>
      </Panel>

      <Panel title="US economy" className="col-span-12 xl:col-span-4">
        <Suspense fallback={<p className="label">Loading</p>}>
          <Economy />
        </Suspense>
      </Panel>

      <Panel title="Earnings calendar · tracked stocks · next 30 days" className="col-span-12 md:col-span-6 xl:col-span-4">
        <Suspense fallback={<p className="label">Loading</p>}>
          <Earnings />
        </Suspense>
      </Panel>

      <Panel title="Market headlines" className="col-span-12 md:col-span-6 xl:col-span-4">
        <Suspense fallback={<p className="label">Loading</p>}>
          <Headlines />
        </Suspense>
      </Panel>

      <Panel title="Watchlist · live" className="col-span-12">
        <QuoteTable quotes={watchlist} showName />
      </Panel>
    </div>
  );
}

function MoverList({ rows }: { rows: { symbol: string; name: string; changePct: number }[] }) {
  return (
    <ul className="numeric-data flex flex-col text-[13px]">
      {rows.map((r) => (
        <li key={r.symbol} className="flex items-center justify-between border-b border-border/60 py-1.5">
          <a href={`/markets/${encodeURIComponent(r.symbol)}`} className="ticker hover:underline">
            {r.symbol}
          </a>
          <span className={r.changePct < 0 ? "text-negative" : "text-positive"}>
            {r.changePct >= 0 ? "+" : ""}
            {r.changePct.toFixed(2)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

async function Economy() {
  if (!researchSources().alphaVantage) return <KeyNeeded what="Fed funds, CPI and unemployment" env="ALPHA_VANTAGE_API_KEY" signup="free at alphavantage.co" />;
  const stats = await getEconomy();
  if (!stats.length) return <p className="text-sm text-secondary">Economic data is unavailable right now. The free Alpha Vantage quota is 25 calls a day.</p>;
  return <EconomyStats stats={stats} />;
}

async function Earnings() {
  const { finnhub, alphaVantage } = researchSources();
  if (!finnhub && !alphaVantage) return <KeyNeeded what="The earnings calendar" env="FINNHUB_API_KEY" signup="free at finnhub.io" />;
  const { rows, source } = await getEarningsCalendar();
  if (!source) return <p className="text-sm text-secondary">The earnings calendar is unavailable right now.</p>;
  return <EarningsCalendar rows={rows} source={source} />;
}

async function Headlines() {
  const { items, source } = await getMarketNews();
  return <NewsList items={items} source={source || "--"} limit={8} empty="No headlines available right now." />;
}
