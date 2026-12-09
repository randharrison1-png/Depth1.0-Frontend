import Link from "next/link";
import { Suspense } from "react";
import { Metric, Panel } from "@/components/matrix";
import { IndicatorChart } from "@/components/charts/IndicatorChart";
import { IntradayVwapChart } from "@/components/charts/IntradayVwapChart";
import { SignalList } from "@/components/signals/SignalList";
import { analyze } from "@/lib/signals";
import { SymbolSearch } from "@/components/market/SymbolSearch";
import { getCandles, getHeatmap, getIntraday, getQuote, knownSymbols } from "@/lib/data";
import { compactUsd } from "@/lib/metrics";
import { getCompanyNews, getEarningsHistory, getFundamentals, researchSources } from "@/lib/data/research";
import { NewsList } from "@/components/research/NewsList";
import { EarningsHistory, FundamentalsTable } from "@/components/research/Fundamentals";
import { KeyNeeded } from "@/components/research/KeyNeeded";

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

      <Panel title={`${symbol} · price, indicators and volume`} className="col-span-12 lg:col-span-8">
        <IndicatorChart daily={daily} weekly={weekly} />
      </Panel>

      <Panel title={`${symbol} · today · 5-minute bars with session VWAP`} className="col-span-12 lg:col-span-8">
        <Suspense fallback={<p className="label">Loading intraday</p>}>
          <Intraday symbol={symbol} />
        </Suspense>
      </Panel>

      <Panel title="Signals · daily" className="col-span-12 lg:col-span-4">
        {(() => {
          const report = analyze(daily);
          return report ? <SignalList report={report} /> : <p className="text-sm text-secondary">Not enough history for signals.</p>;
        })()}
      </Panel>

      <Panel title={`${symbol} · news`} className="col-span-12 lg:col-span-6">
        <Suspense fallback={<p className="label">Loading headlines</p>}>
          <CompanyNews symbol={symbol} />
        </Suspense>
      </Panel>
      <Panel title="Fundamentals" className="col-span-12 lg:col-span-6">
        <Suspense fallback={<p className="label">Loading fundamentals</p>}>
          <CompanyFundamentals symbol={symbol} price={quote.price} />
        </Suspense>
      </Panel>
      <Panel title="Earnings history · EPS vs estimate" className="col-span-12">
        <Suspense fallback={<p className="label">Loading earnings</p>}>
          <CompanyEarnings symbol={symbol} />
        </Suspense>
      </Panel>
    </div>
  );
}

const isStock = (s: string) => !/[\^=]/.test(s) && !s.endsWith(".NYB");

async function CompanyNews({ symbol }: { symbol: string }) {
  const { items, source } = await getCompanyNews(symbol);
  return <NewsList items={items} source={source || "--"} empty="No headlines available right now." />;
}

const NEEDS_KEY = (
  <KeyNeeded what="Fundamentals and earnings" env="ALPHA_VANTAGE_API_KEY or FINNHUB_API_KEY" signup="free at alphavantage.co and finnhub.io" />
);

async function CompanyFundamentals({ symbol, price }: { symbol: string; price: number }) {
  if (!isStock(symbol)) return <p className="text-sm text-secondary">Fundamentals apply to stocks only.</p>;
  const { alphaVantage, finnhub } = researchSources();
  if (!alphaVantage && !finnhub) return NEEDS_KEY;
  const data = await getFundamentals(symbol);
  if (!data) return <p className="text-sm text-secondary">Fundamentals are unavailable right now. The free Alpha Vantage quota is 25 calls a day, so try again later.</p>;
  return <FundamentalsTable data={data} price={price} />;
}

async function CompanyEarnings({ symbol }: { symbol: string }) {
  if (!isStock(symbol)) return <p className="text-sm text-secondary">Earnings apply to stocks only.</p>;
  const { alphaVantage, finnhub } = researchSources();
  if (!alphaVantage && !finnhub) return NEEDS_KEY;
  const { quarters, source } = await getEarningsHistory(symbol);
  if (!quarters.length) return <p className="text-sm text-secondary">Earnings history is unavailable right now.</p>;
  return <EarningsHistory quarters={quarters} source={source} />;
}

async function Intraday({ symbol }: { symbol: string }) {
  return <IntradayVwapChart bars={await getIntraday(symbol)} />;
}
