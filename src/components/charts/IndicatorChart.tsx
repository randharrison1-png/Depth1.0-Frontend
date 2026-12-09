"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CandlestickSeries, HistogramSeries, LineSeries, LineStyle, createChart, type IChartApi, type UTCTimestamp } from "lightweight-charts";
import type { Candle } from "@/lib/data/types";
import { atr, bollinger, ema, macd, obv, rollingVwap, rsi, sma, stochastic, type Series } from "@/lib/indicators";
import { colors } from "@/lib/theme";
import { matrixChartOptions } from "./lwc";

const RANGES = [
  { id: "1M", tf: "1D", bars: 22 },
  { id: "3M", tf: "1D", bars: 64 },
  { id: "6M", tf: "1D", bars: 128 },
  { id: "1Y", tf: "1D", bars: 252 },
  { id: "2Y", tf: "1D", bars: 504 },
  { id: "5Y", tf: "1W", bars: 260 },
] as const;

/* Monochrome line styles: brightness and dash pattern tell series apart (no hues in MATRIX). */
const OVERLAYS = {
  ema921: { label: "EMA 9 / 21" },
  ema50200: { label: "EMA 50 / 200" },
  sma2050: { label: "SMA 20 / 50" },
  bb: { label: "Bollinger 20,2" },
  vwap: { label: "VWAP 20" },
} as const;
const PANES = {
  rsi: { label: "RSI 14" },
  macd: { label: "MACD 12,26,9" },
  stoch: { label: "Stoch 14,3" },
  atr: { label: "ATR 14" },
  obv: { label: "OBV" },
} as const;
type OverlayId = keyof typeof OVERLAYS;
type PaneId = keyof typeof PANES;

type Line = { values: Series; color: string; style?: LineStyle; width?: 1 | 2; title: string };

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`numeric-data h-7 cursor-pointer border px-2.5 text-[11px] ${on ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-background text-secondary hover:text-primary"}`}
    >
      {children}
    </button>
  );
}

export function IndicatorChart({ daily, weekly }: { daily: Candle[]; weekly: Candle[] }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("6M");
  const [overlays, setOverlays] = useState<Set<OverlayId>>(new Set(["ema921", "ema50200"]));
  const [panes, setPanes] = useState<Set<PaneId>>(new Set(["rsi", "macd"]));
  const ref = useRef<HTMLDivElement>(null);
  const r = RANGES.find((x) => x.id === range)!;
  const all = r.tf === "1D" ? daily : weekly;

  // Compute on the full history, then show the visible window, so long averages have no warm-up gap.
  const data = useMemo(() => {
    const close = all.map((c) => c.close);
    return {
      e9: ema(close, 9), e21: ema(close, 21), e50: ema(close, 50), e200: ema(close, 200),
      s20: sma(close, 20), s50: sma(close, 50),
      bb: bollinger(close, 20, 2),
      vwap: rollingVwap(all, 20),
      rsi: rsi(close, 14), macd: macd(close), stoch: stochastic(all), atr: atr(all, 14), obv: obv(all),
    };
  }, [all]);

  const height = 400 + panes.size * 130;

  useEffect(() => {
    if (!ref.current) return;
    const start = Math.max(0, all.length - r.bars);
    const candles = all.slice(start);
    const t = (i: number) => all[i].time as UTCTimestamp;
    const pts = (s: Series) => s.flatMap((v, i) => (i >= start && v !== null ? [{ time: t(i), value: v }] : []));
    const chart: IChartApi = createChart(ref.current, matrixChartOptions(height));
    const base = { lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false } as const;
    const addLine = (l: Line, pane = 0) => chart.addSeries(LineSeries, { ...base, color: l.color, lineWidth: l.width ?? 1, lineStyle: l.style ?? LineStyle.Solid, title: "" }, pane).setData(pts(l.values));

    const candle = chart.addSeries(CandlestickSeries, {
      upColor: colors.textPrimary, borderUpColor: colors.textPrimary, wickUpColor: colors.textPrimary,
      downColor: colors.surfaceElevated, borderDownColor: colors.textPrimary, wickDownColor: colors.textPrimary,
      priceLineStyle: LineStyle.Dashed, priceLineColor: colors.textSecondary,
    });
    candle.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })));
    candle.priceScale().applyOptions({ scaleMargins: { top: 0.06, bottom: 0.22 } });
    const avgVol = candles.reduce((s, c) => s + c.volume, 0) / Math.max(candles.length, 1);
    const vol = chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    vol.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.volume, color: c.volume > avgVol * 1.8 ? colors.textSecondary : colors.border })));

    if (overlays.has("ema921")) {
      addLine({ values: data.e9, color: colors.textPrimary, title: "EMA 9" });
      addLine({ values: data.e21, color: colors.textSecondary, title: "EMA 21" });
    }
    if (overlays.has("ema50200")) {
      addLine({ values: data.e50, color: colors.textSecondary, style: LineStyle.Dashed, title: "EMA 50" });
      addLine({ values: data.e200, color: colors.textPrimary, style: LineStyle.Dashed, width: 2, title: "EMA 200" });
    }
    if (overlays.has("sma2050")) {
      addLine({ values: data.s20, color: colors.inactive, title: "SMA 20" });
      addLine({ values: data.s50, color: colors.inactive, style: LineStyle.Dashed, title: "SMA 50" });
    }
    if (overlays.has("bb")) {
      addLine({ values: data.bb.upper, color: colors.inactive, style: LineStyle.Dotted, title: "BB upper" });
      addLine({ values: data.bb.mid, color: colors.border, style: LineStyle.Dotted, title: "BB mid" });
      addLine({ values: data.bb.lower, color: colors.inactive, style: LineStyle.Dotted, title: "BB lower" });
    }
    if (overlays.has("vwap")) addLine({ values: data.vwap, color: colors.textPrimary, style: LineStyle.LargeDashed, title: "VWAP 20" });

    let pane = 0;
    if (panes.has("rsi")) {
      pane++;
      const s = chart.addSeries(LineSeries, { ...base, color: colors.textPrimary, lineWidth: 1, lastValueVisible: true }, pane);
      s.setData(pts(data.rsi));
      s.createPriceLine({ price: 70, color: colors.signalRed, lineStyle: LineStyle.Dotted, lineWidth: 1, axisLabelVisible: true, title: "" });
      s.createPriceLine({ price: 30, color: colors.textSecondary, lineStyle: LineStyle.Dotted, lineWidth: 1, axisLabelVisible: true, title: "" });
    }
    if (panes.has("macd")) {
      pane++;
      const h = chart.addSeries(HistogramSeries, { lastValueVisible: false, priceLineVisible: false }, pane);
      h.setData(data.macd.hist.flatMap((v, i) => (i >= start && v !== null ? [{ time: t(i), value: v, color: v >= 0 ? colors.inactive : colors.mutedRed }] : [])));
      addLine({ values: data.macd.line, color: colors.textPrimary, title: "MACD" }, pane);
      addLine({ values: data.macd.signal, color: colors.signalRed, style: LineStyle.Dashed, title: "Signal" }, pane);
    }
    if (panes.has("stoch")) {
      pane++;
      const s = chart.addSeries(LineSeries, { ...base, color: colors.textPrimary, lineWidth: 1 }, pane);
      s.setData(pts(data.stoch.k));
      s.createPriceLine({ price: 80, color: colors.inactive, lineStyle: LineStyle.Dotted, lineWidth: 1, axisLabelVisible: false, title: "" });
      s.createPriceLine({ price: 20, color: colors.inactive, lineStyle: LineStyle.Dotted, lineWidth: 1, axisLabelVisible: false, title: "" });
      addLine({ values: data.stoch.d, color: colors.textSecondary, style: LineStyle.Dashed, title: "%D" }, pane);
    }
    if (panes.has("atr")) {
      pane++;
      chart.addSeries(LineSeries, { ...base, color: colors.textSecondary, lineWidth: 1, lastValueVisible: true }, pane).setData(pts(data.atr));
    }
    if (panes.has("obv")) {
      pane++;
      chart.addSeries(LineSeries, { ...base, color: colors.textSecondary, lineWidth: 1, priceFormat: { type: "volume" } }, pane).setData(pts(data.obv));
    }
    chart.panes().forEach((p, i) => p.setStretchFactor(i === 0 ? 3 : 1));
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [all, data, r, overlays, panes, height]);

  const flip = <T,>(set: Set<T>, setter: (s: Set<T>) => void, id: T) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  };

  const i = all.length - 1;
  const legend: [string, number | null][] = [
    ...(overlays.has("ema921") ? ([["EMA 9", data.e9[i]], ["EMA 21", data.e21[i]]] as [string, number | null][]) : []),
    ...(overlays.has("ema50200") ? ([["EMA 50", data.e50[i]], ["EMA 200", data.e200[i]]] as [string, number | null][]) : []),
    ...(overlays.has("sma2050") ? ([["SMA 20", data.s20[i]], ["SMA 50", data.s50[i]]] as [string, number | null][]) : []),
    ...(overlays.has("bb") ? ([["BB up", data.bb.upper[i]], ["BB low", data.bb.lower[i]]] as [string, number | null][]) : []),
    ...(overlays.has("vwap") ? ([["VWAP 20", data.vwap[i]]] as [string, number | null][]) : []),
    ...(panes.has("rsi") ? ([["RSI", data.rsi[i]]] as [string, number | null][]) : []),
    ...(panes.has("macd") ? ([["MACD", data.macd.line[i]], ["Sig", data.macd.signal[i]]] as [string, number | null][]) : []),
    ...(panes.has("stoch") ? ([["%K", data.stoch.k[i]]] as [string, number | null][]) : []),
    ...(panes.has("atr") ? ([["ATR", data.atr[i]]] as [string, number | null][]) : []),
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        {RANGES.map((x) => (
          <Toggle key={x.id} on={range === x.id} onClick={() => setRange(x.id)}>
            {x.id}
          </Toggle>
        ))}
        <span className="mx-2 h-4 w-px bg-border" />
        {(Object.keys(OVERLAYS) as OverlayId[]).map((id) => (
          <Toggle key={id} on={overlays.has(id)} onClick={() => flip(overlays, setOverlays, id)}>
            {OVERLAYS[id].label}
          </Toggle>
        ))}
        <span className="mx-2 h-4 w-px bg-border" />
        {(Object.keys(PANES) as PaneId[]).map((id) => (
          <Toggle key={id} on={panes.has(id)} onClick={() => flip(panes, setPanes, id)}>
            {PANES[id].label}
          </Toggle>
        ))}
      </div>
      <div className="numeric-data flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-secondary">
        {legend.map(([k, v]) => (
          <span key={k}>
            {k} <span className="text-primary">{v === null || v === undefined ? "--" : Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v.toFixed(2)}</span>
          </span>
        ))}
      </div>
      <div ref={ref} style={{ height }} className="w-full" />
    </div>
  );
}
