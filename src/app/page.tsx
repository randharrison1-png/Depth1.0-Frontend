import {
  Button,
  Clock,
  DotLine,
  Gauge,
  IconButton,
  Metric,
  Panel,
  PnlBars,
  PositionsTable,
  StatusIndicator,
  type PositionRow,
} from "@/components/matrix";

/*
 * MATRIX theme preview. Every number on this page is SAMPLE DATA for styling only,
 * not live market data or real strategy results.
 */

function series(seed: number, n: number, drift = 0.15) {
  const out: number[] = [];
  let v = 100;
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    v += (s / 233280 - 0.5 + drift * 0.1) * 3;
    out.push(Number(v.toFixed(2)));
  }
  return out;
}

const positions: PositionRow[] = [
  { symbol: "NVDA", qty: 20, price: 184.62, pnl: 84.2, trend: series(1, 24) },
  { symbol: "AAPL", qty: 10, price: 248.31, pnl: 32.8, trend: series(2, 24) },
  { symbol: "TSLA", qty: 15, price: 342.8, pnl: -42.6, trend: series(3, 24, -0.8) },
  { symbol: "MSFT", qty: 8, price: 428.2, pnl: 21.4, trend: series(4, 24) },
  { symbol: "AMD", qty: 25, price: 162.45, pnl: 62.25, trend: series(5, 24) },
];

const navItems = [
  { label: "Overview", d: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" },
  { label: "Shipping", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" },
  { label: "Markets", d: "M4 20V10M10 20V4M16 20v-8M22 20H2" },
  { label: "Strategies", d: "M3 17l6-6 4 4 8-8M15 7h6v6" },
  { label: "Funds", d: "M3 7h18v13H3zM3 7l3-4h12l3 4M12 11v5" },
  { label: "Alerts", d: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" },
  { label: "Settings", d: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const log = [
  ["15:50:01", "UNIVERSE SCANNED"],
  ["15:51:42", "CATALYSTS VALIDATED"],
  ["15:53:18", "CANDIDATES RANKED"],
  ["15:55:00", "AWAITING EXECUTION"],
];

export default function Home() {
  const equity = series(7, 64, 0.6);
  const price = series(11, 96, 0.3);
  const volume = series(13, 96, 0).map((v) => Math.abs(v - 95));
  const volMax = Math.max(...volume);

  return (
    <div className="grid min-h-screen grid-cols-[var(--sidebar-width)_1fr] grid-rows-[var(--header-height)_1fr]">
      {/* Header */}
      <header className="col-span-2 flex items-center justify-between border-b border-border px-4">
        <span className="display-metric text-2xl tracking-wider">DEPTH1.0.</span>
        <div className="flex items-center gap-4">
          <Clock />
          <StatusIndicator status="live">Market open</StatusIndicator>
        </div>
      </header>

      {/* Sidebar */}
      <nav className="flex flex-col items-center gap-2 border-r border-border py-3" aria-label="Main">
        {navItems.map((item, i) => (
          <IconButton key={item.label} label={item.label} active={i === 0}>
            <Icon d={item.d} />
          </IconButton>
        ))}
      </nav>

      {/* 12-column bento grid */}
      <main className="grid auto-rows-min grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
        <p className="label col-span-12 border border-dashed border-border px-3 py-2">
          Theme preview · all figures are sample data for styling only
        </p>

        <Panel title="Equity" className="col-span-12 md:col-span-6 xl:col-span-4">
          <Metric label="Total value" value="$128,402.17" change={1.84} size="lg" />
          <DotLine data={equity} height={48} area />
          <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
            <Metric label="Positions" value="05" />
            <Metric label="Buying pwr" value="42.1K" />
            <Metric label="Win rate" value="61%" />
          </div>
        </Panel>

        <Panel title="Daily P&L" className="col-span-12 md:col-span-6 xl:col-span-4">
          <Metric label="Today" value="+$2,318" change={0.42} />
          <PnlBars data={series(21, 30, 0).map((v) => v - 100)} />
        </Panel>

        <Panel title="Risk" className="col-span-12 xl:col-span-4">
          <Gauge label="Margin utilization" value={38.5} />
          <Gauge label="Model confidence" value={84} />
          <Gauge label="Daily loss limit" value={92.3} critical />
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button variant="buy">Buy / Long</Button>
            <Button variant="sell">Sell / Short</Button>
            <Button variant="neutral">Run backtest</Button>
            <Button variant="danger">Stop trading</Button>
          </div>
        </Panel>

        <Panel title="SPY · 5m" meta={<span className="numeric-data text-sm">684.21</span>} className="col-span-12 xl:col-span-8">
          <div className="relative border-b border-dotted border-border">
            <DotLine data={price} height={220} variant="solid" />
            <div className="absolute inset-x-0 top-[30%] border-t border-dashed border-inactive" aria-hidden />
          </div>
          <div className="flex h-12 items-end gap-px">
            {volume.map((v, i) => (
              <div key={i} className={`flex-1 ${v > volMax * 0.8 ? "bg-primary" : "bg-inactive"}`} style={{ height: `${(v / volMax) * 100}%` }} />
            ))}
          </div>
        </Panel>

        <Panel title="Watchlist" className="col-span-12 xl:col-span-4">
          <PositionsTable rows={positions} />
        </Panel>

        <Panel title="Strategy 001" meta={<StatusIndicator status="live">Running</StatusIndicator>} className="col-span-12 lg:col-span-6">
          <p className="text-sm font-medium uppercase tracking-[0.04em]">Catalyst-validated overnight continuation</p>
          <div className="grid grid-cols-2 gap-4 border-y border-border py-3">
            <Metric label="Win rate" value="87.6%" />
            <Metric label="Profit factor" value="1.70" />
            <Metric label="Total trades" value="187" />
            <Metric label="Max drawdown" value="0.86%" />
          </div>
          <Gauge label="Model confidence" value={84} segments={40} />
        </Panel>

        <Panel title="Execution log" meta={<span className="size-1.5 rounded-full! bg-signal animate-[matrix-blink_1s_linear_infinite]" aria-label="Recording" />} className="col-span-12 lg:col-span-6">
          <ol className="log flex flex-col gap-1">
            {log.map(([t, msg]) => (
              <li key={t} className="flex gap-4">
                <span className="text-secondary">{t}</span>
                <span>{msg}</span>
              </li>
            ))}
            <li className="flex gap-4">
              <span className="text-secondary">15:55:04</span>
              <span className="text-signal">RISK LIMIT 92% · ORDERS THROTTLED</span>
            </li>
          </ol>
        </Panel>
      </main>
    </div>
  );
}
