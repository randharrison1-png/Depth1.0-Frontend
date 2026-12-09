import type { SignalReport } from "@/lib/signals";

const ago = (n: number) => (n === 0 ? "today" : n === 1 ? "1 day ago" : `${n} days ago`);

/** Active signals for one stock, plus the key indicator readings behind them. */
export function SignalList({ report }: { report: SignalReport }) {
  const s = report.snapshot;
  const num = (v: number | null, d = 2) => (v === null ? "--" : v.toFixed(d));
  const rel = (v: number | null) => (v === null ? "--" : `${s.close >= v ? "above" : "below"} (${((s.close / v - 1) * 100).toFixed(1)}%)`);
  const rows: [string, string, boolean?][] = [
    ["Trend (EMA 50 / 200)", s.trend === "up" ? "Uptrend" : s.trend === "down" ? "Downtrend" : "Sideways", s.trend === "down"],
    ["vs EMA 21", rel(s.ema21), s.ema21 !== null && s.close < s.ema21],
    ["vs EMA 50", rel(s.ema50), s.ema50 !== null && s.close < s.ema50],
    ["vs EMA 200", rel(s.ema200), s.ema200 !== null && s.close < s.ema200],
    ["vs VWAP 20D", rel(s.vwap20), s.vwap20 !== null && s.close < s.vwap20],
    ["RSI 14", num(s.rsi14, 1), s.rsi14 !== null && s.rsi14 > 70],
    ["MACD hist", num(s.macdHist), s.macdHist !== null && s.macdHist < 0],
    ["Bollinger %B", num(s.bbPctB)],
    ["ATR 14", s.atr14 === null ? "--" : `${s.atr14.toFixed(2)} (${s.atrPct?.toFixed(1)}%)`],
    ["From 52W high", s.from52wHigh === null ? "--" : `${s.from52wHigh.toFixed(1)}%`],
    ["Rel. volume", s.relVolume === null ? "--" : `${s.relVolume.toFixed(2)}x`],
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="label">Signal score</span>
        <span className={`display-metric text-2xl ${report.score < 0 ? "text-negative" : ""}`}>
          {report.score > 0 ? "+" : ""}
          {report.score}
        </span>
      </div>
      {report.signals.length ? (
        <ul className="flex flex-col gap-1">
          {report.signals.map((sig) => (
            <li key={sig.kind} className="flex items-center justify-between gap-2 border-b border-border/60 py-1 text-[13px]">
              <span className="flex items-center gap-2">
                <span className={`inline-block h-2 w-2 rounded-full ${sig.bias === "bear" ? "bg-signal" : sig.bias === "bull" ? "bg-primary" : "bg-inactive"}`} />
                {sig.label}
              </span>
              <span className="numeric-data text-[11px] text-secondary">{sig.detail ?? ago(sig.barsAgo)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-secondary">No active signals.</p>
      )}
      <dl className="numeric-data grid grid-cols-1 text-[12px]">
        {rows.map(([k, v, bad]) => (
          <div key={k} className="flex justify-between border-b border-border/60 py-1">
            <dt className="label">{k}</dt>
            <dd className={bad ? "text-negative" : ""}>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
