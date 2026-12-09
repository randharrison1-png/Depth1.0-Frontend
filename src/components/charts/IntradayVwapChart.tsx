"use client";

import { useEffect, useRef } from "react";
import { CandlestickSeries, HistogramSeries, LineSeries, LineStyle, createChart, type UTCTimestamp } from "lightweight-charts";
import type { Candle } from "@/lib/data/types";
import { ema, sessionVwap } from "@/lib/indicators";
import { colors } from "@/lib/theme";
import { matrixChartOptions } from "./lwc";

const NY = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hour12: false });

/** Today's 5-minute bars with session VWAP, its 1 and 2 standard-deviation bands, and EMA 9 / 20. */
export function IntradayVwapChart({ bars, height = 340 }: { bars: Candle[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !bars.length) return;
    const chart = createChart(ref.current, {
      ...matrixChartOptions(height),
      timeScale: { borderColor: colors.border, timeVisible: true, secondsVisible: false, tickMarkFormatter: (t: number) => NY.format(new Date(t * 1000)) },
      localization: { timeFormatter: (t: number) => `${NY.format(new Date(t * 1000))} ET` },
    });
    const time = (c: Candle) => c.time as UTCTimestamp;
    const candle = chart.addSeries(CandlestickSeries, {
      upColor: colors.textPrimary, borderUpColor: colors.textPrimary, wickUpColor: colors.textPrimary,
      downColor: colors.surfaceElevated, borderDownColor: colors.textPrimary, wickDownColor: colors.textPrimary,
      priceLineStyle: LineStyle.Dashed, priceLineColor: colors.textSecondary,
    });
    candle.setData(bars.map((c) => ({ time: time(c), open: c.open, high: c.high, low: c.low, close: c.close })));
    candle.priceScale().applyOptions({ scaleMargins: { top: 0.06, bottom: 0.2 } });
    const vol = chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    vol.setData(bars.map((c) => ({ time: time(c), value: c.volume, color: colors.border })));

    // VWAP bands: volume-weighted standard deviation of typical price around VWAP.
    const vwap = sessionVwap(bars);
    let pv2 = 0, v = 0;
    const sd = bars.map((b, i) => {
      const tp = (b.high + b.low + b.close) / 3;
      pv2 += tp * tp * b.volume;
      v += b.volume;
      const w = vwap[i];
      return w === null || !v ? null : Math.sqrt(Math.max(pv2 / v - w * w, 0));
    });
    const base = { lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false } as const;
    const line = (vals: (number | null)[], color: string, style: LineStyle, width: 1 | 2 = 1) =>
      chart.addSeries(LineSeries, { ...base, color, lineStyle: style, lineWidth: width }).setData(bars.flatMap((b, i) => (vals[i] === null ? [] : [{ time: time(b), value: vals[i]! }])));
    line(vwap, colors.textPrimary, LineStyle.Solid, 2);
    line(vwap.map((w, i) => (w === null || sd[i] === null ? null : w + sd[i]!)), colors.inactive, LineStyle.Dashed);
    line(vwap.map((w, i) => (w === null || sd[i] === null ? null : w - sd[i]!)), colors.inactive, LineStyle.Dashed);
    line(vwap.map((w, i) => (w === null || sd[i] === null ? null : w + 2 * sd[i]!)), colors.border, LineStyle.Dotted);
    line(vwap.map((w, i) => (w === null || sd[i] === null ? null : w - 2 * sd[i]!)), colors.border, LineStyle.Dotted);
    const close = bars.map((b) => b.close);
    line(ema(close, 9), colors.textSecondary, LineStyle.Solid);
    line(ema(close, 20), colors.textSecondary, LineStyle.Dashed);
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [bars, height]);

  if (!bars.length) return <p className="text-sm text-secondary">Intraday bars are unavailable right now.</p>;
  const vw = sessionVwap(bars).at(-1) ?? null;
  const last = bars[bars.length - 1].close;
  const diff = vw ? (last / vw - 1) * 100 : null;
  return (
    <div className="flex flex-col gap-2">
      <div className="numeric-data flex flex-wrap gap-x-4 text-[11px] text-secondary">
        <span>
          VWAP <span className="text-primary">{vw?.toFixed(2) ?? "--"}</span>
        </span>
        <span>
          Last vs VWAP <span className={diff !== null && diff < 0 ? "text-negative" : "text-primary"}>{diff === null ? "--" : `${diff >= 0 ? "+" : ""}${diff.toFixed(2)}%`}</span>
        </span>
        <span>Bands ±1σ dashed, ±2σ dotted · EMA 9 solid, EMA 20 dashed</span>
      </div>
      <div ref={ref} style={{ height }} className="w-full" />
    </div>
  );
}
