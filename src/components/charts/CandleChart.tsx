"use client";

import { useEffect, useRef } from "react";
import { CandlestickSeries, HistogramSeries, LineSeries, LineStyle, createChart, type UTCTimestamp } from "lightweight-charts";
import type { Candle } from "@/lib/data/types";
import { colors } from "@/lib/theme";
import { matrixChartOptions } from "./lwc";

function sma(candles: Candle[], n: number) {
  const out: { time: UTCTimestamp; value: number }[] = [];
  let sum = 0;
  candles.forEach((c, i) => {
    sum += c.close;
    if (i >= n) sum -= candles[i - n].close;
    if (i >= n - 1) out.push({ time: c.time as UTCTimestamp, value: sum / n });
  });
  return out;
}

/**
 * Candles (spec 5.1): solid white up bodies, hollow charcoal down bodies with white outlines.
 * Volume (5.5) sits underneath on a shared time axis; unusual spikes are white.
 */
export function CandleChart({ candles, height = 420, showSma = true }: { candles: Candle[]; height?: number; showSma?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, matrixChartOptions(height));
    const candle = chart.addSeries(CandlestickSeries, {
      upColor: colors.textPrimary,
      borderUpColor: colors.textPrimary,
      wickUpColor: colors.textPrimary,
      downColor: colors.surfaceElevated,
      borderDownColor: colors.textPrimary,
      wickDownColor: colors.textPrimary,
      priceLineStyle: LineStyle.Dashed,
      priceLineColor: colors.textSecondary,
    });
    candle.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })));
    candle.priceScale().applyOptions({ scaleMargins: { top: 0.06, bottom: 0.26 } });

    const avgVol = candles.reduce((s, c) => s + c.volume, 0) / Math.max(candles.length, 1);
    const volume = chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    volume.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    volume.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.volume, color: c.volume > avgVol * 1.8 ? colors.textPrimary : colors.inactive })));

    if (showSma) {
      const s20 = chart.addSeries(LineSeries, { color: colors.textSecondary, lineWidth: 1, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
      s20.setData(sma(candles, 20));
      const s50 = chart.addSeries(LineSeries, { color: colors.inactive, lineWidth: 1, lineStyle: LineStyle.Dashed, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
      s50.setData(sma(candles, 50));
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [candles, height, showSma]);

  return <div ref={ref} style={{ height }} className="w-full" />;
}
