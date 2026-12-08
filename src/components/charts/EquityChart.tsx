"use client";

import { useEffect, useRef } from "react";
import { LineSeries, LineStyle, createChart, type Time } from "lightweight-charts";
import { colors } from "@/lib/theme";
import { matrixChartOptions } from "./lwc";

export type EquitySeries = { label: string; data: { date: string; value: number }[]; style?: "solid" | "dashed" | "dotted"; color?: string };

const styleMap = { solid: LineStyle.Solid, dashed: LineStyle.Dashed, dotted: LineStyle.Dotted } as const;

/** Strategy comparison lines: white, grey and dashed, linear only (spec 5.2, section 6). */
export function EquityChart({ series, height = 320, percent = false }: { series: EquitySeries[]; height?: number; percent?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, matrixChartOptions(height));
    const palette = [colors.textPrimary, colors.textSecondary, colors.inactive, "#777777", "#BBBBBB"];
    series.forEach((s, i) => {
      const line = chart.addSeries(LineSeries, {
        color: s.color ?? palette[i % palette.length],
        lineWidth: 1,
        lineStyle: styleMap[s.style ?? "solid"],
        title: s.label,
        priceLineVisible: false,
        priceFormat: percent ? { type: "custom", formatter: (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%` } : { type: "price", precision: 0, minMove: 1 },
      });
      line.setData(s.data.map((p) => ({ time: p.date as Time, value: p.value })));
    });
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [series, height, percent]);

  return <div ref={ref} style={{ height }} className="w-full" />;
}
