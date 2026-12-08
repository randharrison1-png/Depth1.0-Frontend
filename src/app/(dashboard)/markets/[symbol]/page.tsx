import Link from "next/link";
import { Suspense } from "react";
import { Metric, Panel } from "@/components/matrix";
import { TickerChart } from "@/components/market/TickerChart";
import { SymbolSearch } from "@/components/market/SymbolSearch";
import { getCandles, getHeatmap, getQuote, knownSymbols } from "@/lib/data";
import { compactUsd } from "@/lib/metrics";

export async function generateStaticParams() {
  return knownSymbols().map((symbol) => ({ symbol }));
}

export default function TickerPage({ params }: PageProps<"/markets/[symbol]">) {
  return (
    <Suspense fallback={<p className="label p-4">Loading</p>}>
      <Ticker params={params} />
    </Suspense>
  );
}

async function Ticker({ params }: { params: Promise<{ symbol: string }> }) {
  const symbol = decodeURIComponent((await params).symbol).toUpperCase();
  const [quote, daily, weekly, universe] = await Promise.all([getQuote(symbol), getCandles(symbol, "1D"), getCandles(symbol, "1W"), getHeatmap()]);
  const meta = universe.find((u) => u.symbol === symbol);
  const year = daily.slice(-252);
  const hi52 = Math.max(...year.map((c) => c.high));
  const lo52 = Math.min(...year.map((c) => c.low));
  const avgVol = year.slice(-30).reduce((s, c) => s + c.volume, 0) / 30;
  const last = daily[daily.length - 1];
  const neg = quote.changePct < 0;
  const ret = (n: number) => (daily.length > n ? last.close / daily[daily.length - 1 - n].close - 1 : null);

  const stats: [string, string][] = [
    ["Open", last.open.toFixed(2)],
    ["High", last.high.toFixed(2)],
    ["Low", last.low.toFixed(2)],
    ["Volume", (last.volume / 1e6).toFixed(2) + "M"],
    ["Avg vol 30D", (avgVol / 1e6).toFixed(2) + "M"],
    ["52W high", hi52.toFixed(2)],
    ["52W low", lo52.toFixed(2)],
    ["Market cap", meta ? compactUsd(meta.marketCap * 1e9) : "--"],
    ["Sector", meta?.sector ?? "--"],
  ];

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <Link href="/markets" className="label hover:text-primary">
            Markets
          </Link>
          <span className="text-inactive">/</span>
          <span className="ticker">{symbol}</span>
        </div>
        <SymbolSearch symbols={knownSymbols()} />
      </div>

      <Panel className="col-span-12 lg:col-span-4">
        <div className="flex items-baseline justify-between">
          <span className="ticker text-xl">{symbol}</span>
          <span className="text-xs text-secondary">{quote.name}</span>
        </div>
        <Metric label="Last" value={quote.price.toFixed(2)} change={quote.changePct} size="lg" />
        <span className={`numeric-data text-xs ${neg ? "text-negative" : "text-positive"}`}>
          {quote.change >= 0 ? "+" : ""}
          {quote.change.toFixed(2)} today
        </span>
        <div className="grid grid-cols-4 gap-2 border-t border-border pt-3">
          {([["1W", 5], ["1M", 21], ["3M", 63], ["1Y", 251]] as const).map(([label, n]) => {
            const r = ret(n);
            return (
              <div key={label} className="flex flex-col gap-1">
                <span className="label">{label}</span>
                <span className={`numeric-data text-sm ${r !== null && r < 0 ? "text-negative" : "text-positive"}`}>
                  {r === null ? "--" : `${r >= 0 ? "+" : ""}${(r * 100).toFixed(1)}%`}
                </span>
              </div>
            );
          })}
        </div>
        <dl className="numeric-data grid grid-cols-1 border-t border-border pt-2 text-[13px]">
          {stats.map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-border/60 py-1.5">
              <dt className="label">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title={`${symbol} · price and volume`} className="col-span-12 lg:col-span-8">
        <TickerChart daily={daily} weekly={weekly} />
      </Panel>

      <Panel title="News" className="col-span-12 lg:col-span-6">
        <p className="text-sm text-secondary">Company news will come from Finnhub&apos;s free news endpoint through the backend relay.</p>
      </Panel>
      <Panel title="Earnings and fundamentals" className="col-span-12 lg:col-span-6">
        <p className="text-sm text-secondary">Earnings history, P/E and dividends will come from Alpha Vantage, fetched once a day and cached.</p>
      </Panel>
    </div>
  );
}
