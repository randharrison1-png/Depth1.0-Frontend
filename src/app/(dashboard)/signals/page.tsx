import Link from "next/link";
import { Metric, Panel } from "@/components/matrix";
import { ScannerTable } from "@/components/signals/ScannerTable";
import { getSignalScan } from "@/lib/data";

export const metadata = { title: "Depth1.0 · Signals" };

const ago = (n: number) => (n === 0 ? "Today" : n === 1 ? "1d ago" : `${n}d ago`);

export default async function SignalsPage() {
  const rows = await getSignalScan();
  const n = rows.length || 1;
  const share = (f: (r: (typeof rows)[number]) => boolean) => (rows.filter(f).length / n) * 100;
  const aboveE50 = share((r) => r.snapshot.ema50 !== null && r.snapshot.close > r.snapshot.ema50);
  const aboveE200 = share((r) => r.snapshot.ema200 !== null && r.snapshot.close > r.snapshot.ema200);
  const aboveVwap = share((r) => r.snapshot.vwap20 !== null && r.snapshot.close > r.snapshot.vwap20);
  const rsis = rows.map((r) => r.snapshot.rsi14).filter((v): v is number => v !== null);
  const avgRsi = rsis.reduce((s, v) => s + v, 0) / Math.max(rsis.length, 1);
  const overbought = rows.filter((r) => (r.snapshot.rsi14 ?? 0) > 70).length;
  const oversold = rows.filter((r) => (r.snapshot.rsi14 ?? 100) < 30).length;

  const events = rows
    .flatMap((r) => r.signals.map((s) => ({ ...s, symbol: r.symbol })))
    .filter((s) => s.bias !== "neutral" || s.kind === "bb-squeeze")
    .sort((a, b) => a.barsAgo - b.barsAgo || a.symbol.localeCompare(b.symbol));

  const sectors = [...new Set(rows.map((r) => r.sector))]
    .map((sector) => {
      const rs = rows.filter((r) => r.sector === sector);
      return {
        sector,
        count: rs.length,
        up: rs.filter((r) => r.snapshot.trend === "up").length,
        down: rs.filter((r) => r.snapshot.trend === "down").length,
        score: rs.reduce((s, r) => s + r.score, 0) / rs.length,
      };
    })
    .sort((a, b) => b.score - a.score);

  const live = rows.every((r) => r.live);

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <h1 className="label col-span-12 text-primary!">
        Signals · {rows.length} tracked stocks · daily bars · refreshed every 15 minutes
        {!live && <span className="text-signal"> · some symbols on sample data</span>}
      </h1>

      <Panel className="col-span-6 md:col-span-3 xl:col-span-2">
        <Metric label="Above EMA 50" value={`${aboveE50.toFixed(0)}%`} />
      </Panel>
      <Panel className="col-span-6 md:col-span-3 xl:col-span-2">
        <Metric label="Above EMA 200" value={`${aboveE200.toFixed(0)}%`} />
      </Panel>
      <Panel className="col-span-6 md:col-span-3 xl:col-span-2">
        <Metric label="Above VWAP 20D" value={`${aboveVwap.toFixed(0)}%`} />
      </Panel>
      <Panel className="col-span-6 md:col-span-3 xl:col-span-2">
        <Metric label="Average RSI" value={avgRsi.toFixed(1)} />
      </Panel>
      <Panel className="col-span-6 md:col-span-3 xl:col-span-2">
        <Metric label="RSI > 70" value={String(overbought)} />
      </Panel>
      <Panel className="col-span-6 md:col-span-3 xl:col-span-2">
        <Metric label="RSI < 30" value={String(oversold)} />
      </Panel>

      <Panel title="Recent signals" className="col-span-12 xl:col-span-5">
        {events.length ? (
          <ul className="flex max-h-[520px] flex-col overflow-y-auto">
            {events.map((e) => (
              <li key={`${e.symbol}-${e.kind}`} className="flex items-center gap-3 border-b border-border/60 py-1.5 text-[13px]">
                <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${e.bias === "bear" ? "bg-signal" : e.bias === "bull" ? "bg-primary" : "bg-inactive"}`} />
                <Link href={`/markets/${encodeURIComponent(e.symbol)}`} className="ticker w-14 shrink-0 hover:underline">
                  {e.symbol}
                </Link>
                <span className="flex-1 truncate">{e.label}</span>
                <span className="numeric-data shrink-0 text-[11px] text-secondary">{e.detail ?? ago(e.barsAgo)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-secondary">No signals right now.</p>
        )}
      </Panel>

      <Panel title="Sector breadth · trend and average score" className="col-span-12 xl:col-span-7">
        <table className="numeric-data w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              <th className="label py-1.5 text-left font-medium">Sector</th>
              <th className="label py-1.5 text-right font-medium">Stocks</th>
              <th className="label py-1.5 text-right font-medium">Uptrend</th>
              <th className="label py-1.5 text-right font-medium">Downtrend</th>
              <th className="label w-1/3 py-1.5 pl-4 text-left font-medium">Avg score</th>
            </tr>
          </thead>
          <tbody>
            {sectors.map((s) => (
              <tr key={s.sector} className="border-b border-border/60">
                <td className="py-1.5 font-sans">{s.sector}</td>
                <td className="py-1.5 text-right text-secondary">{s.count}</td>
                <td className="py-1.5 text-right">{s.up}</td>
                <td className={`py-1.5 text-right ${s.down ? "text-negative" : ""}`}>{s.down}</td>
                <td className="py-1.5 pl-4">
                  <div className="flex items-center gap-2">
                    <div className="relative h-2 flex-1 bg-border/40">
                      <div
                        className={`absolute top-0 h-2 ${s.score < 0 ? "right-1/2 bg-signal" : "left-1/2 bg-primary"}`}
                        style={{ width: `${Math.min(Math.abs(s.score) / 4, 1) * 50}%` }}
                      />
                    </div>
                    <span className={`w-10 text-right ${s.score < 0 ? "text-negative" : ""}`}>{s.score.toFixed(1)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-secondary">
          Score is bullish signals minus bearish ones, plus one for an uptrend (price above EMA 50 above EMA 200) or minus one for a downtrend.
        </p>
      </Panel>

      <Panel title="Scanner · click a column to sort" className="col-span-12">
        <ScannerTable rows={rows} />
      </Panel>
    </div>
  );
}
