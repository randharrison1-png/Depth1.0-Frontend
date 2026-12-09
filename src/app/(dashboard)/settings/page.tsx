import Link from "next/link";
import { Panel, StatusIndicator } from "@/components/matrix";
import { ColorModeToggle } from "@/components/layout/ColorModeToggle";

export const metadata = { title: "Depth1.0 · Settings" };

const FEEDS = [
  { name: "Depth1.0 backend", env: "DEPTH_API_URL", role: "Strategies, fund, investors, alerts" },
  { name: "Yahoo Finance (public)", env: "(no key)", role: "Indices, world markets, rates, VIX, futures, FX, headlines; US stocks when Alpaca is not set" },
  { name: "Alpaca market data", env: "ALPACA_API_KEY_ID", role: "US stock quotes, intraday bars, daily candles" },
  { name: "Finnhub (free)", env: "FINNHUB_API_KEY", role: "Company and market news, earnings calendar, backup fundamentals" },
  { name: "Alpha Vantage (free)", env: "ALPHA_VANTAGE_API_KEY", role: "Fundamentals, earnings history, Fed funds, CPI, unemployment (25 calls a day, cached daily)" },
  { name: "Live relay WebSocket", env: "NEXT_PUBLIC_RELAY_WS_URL", role: "Streaming quotes (optional; pages poll every 15s without it)" },
];

export default function SettingsPage() {
  const configured = (env: string) =>
    env === "DEPTH_API_URL"
      ? Boolean(process.env.DEPTH_API_URL)
      : env === "NEXT_PUBLIC_RELAY_WS_URL"
        ? Boolean(process.env.NEXT_PUBLIC_RELAY_WS_URL)
        : env === "FINNHUB_API_KEY" || env === "ALPHA_VANTAGE_API_KEY"
          ? Boolean(process.env[env])
          : env === "ALPACA_API_KEY_ID"
          ? Boolean(process.env.ALPACA_API_KEY_ID && process.env.ALPACA_API_SECRET_KEY)
          : true;
  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <h1 className="label col-span-12 text-primary!">Settings</h1>

      <Panel title="Data feeds" className="col-span-12 xl:col-span-8 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              {["Feed", "Config", "Provides", "Status"].map((h, i) => (
                <th key={h} className={`label py-1.5 font-medium ${i === 3 ? "text-right" : "text-left"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FEEDS.map((f) => {
              const c = configured(f.env);
              return (
                <tr key={f.name} className="border-b border-border/60">
                  <td className="py-2">{f.name}</td>
                  <td className="numeric-data py-2 text-xs text-secondary">{f.env}</td>
                  <td className="py-2 text-secondary">{f.role}</td>
                  <td className="py-2 text-right">
                    <StatusIndicator status={c ? "live" : "idle"}>{c ? "Connected" : "Not set"}</StatusIndicator>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      <Panel title="Display" className="col-span-12 xl:col-span-4">
        <ColorModeToggle />
        <p className="text-xs text-secondary">MATRIX mode shows gains in white. Classic mode shows gains in green.</p>
        <Link href="/theme" className="label hover:text-primary">Open theme preview</Link>
      </Panel>

      <Panel title="Access" className="col-span-12 xl:col-span-4">
        <p className="text-sm">The site uses one shared password, set in the <span className="numeric-data">DASHBOARD_PASSWORD</span> environment variable. Change it there to lock everyone out.</p>
      </Panel>
    </div>
  );
}
