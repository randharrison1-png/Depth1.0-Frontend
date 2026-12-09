import { Panel } from "@/components/matrix";
import { Heatmap, HeatmapLegend } from "@/components/charts/Heatmap";
import { IndexCards } from "@/components/market/IndexCards";
import { QuoteTable } from "@/components/market/QuoteTable";
import { WorldMarkets } from "@/components/market/WorldMarkets";
import { SymbolSearch } from "@/components/market/SymbolSearch";
import { getHeatmap, getIndices, getQuotes, getWatchlist, getWorldMarkets, knownSymbols } from "@/lib/data";
import { marketSource } from "@/lib/market";

export const metadata = { title: "Depth1.0 · Markets" };

export default async function MarketsPage() {
  const [indices, heatmap, world, watchlist, macro] = await Promise.all([
    getIndices(),
    getHeatmap(),
    getWorldMarkets(),
    getWatchlist(),
    getQuotes(["USO", "BNO", "UNG", "GLD", "TLT"]),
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

      <Panel title="Commodities and rates · ETF proxies" className="col-span-12 xl:col-span-4">
        <QuoteTable quotes={macro} showName compact />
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
