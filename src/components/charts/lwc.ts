import { ColorType, CrosshairMode, LineStyle, type DeepPartial, type ChartOptions } from "lightweight-charts";
import { colors } from "@/lib/theme";

/** MATRIX styling for TradingView Lightweight Charts (spec section 5). */
export function matrixChartOptions(height: number): DeepPartial<ChartOptions> {
  return {
    height,
    autoSize: true,
    layout: {
      background: { type: ColorType.Solid, color: colors.surface },
      textColor: colors.textSecondary,
      fontFamily: "IBM Plex Mono, ui-monospace, monospace",
      fontSize: 11,
      attributionLogo: false,
    },
    grid: {
      vertLines: { color: colors.border, style: LineStyle.Dotted },
      horzLines: { color: colors.border, style: LineStyle.Dotted },
    },
    rightPriceScale: { borderColor: colors.border },
    timeScale: { borderColor: colors.border, timeVisible: false },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: { color: colors.inactive, style: LineStyle.Dashed, labelBackgroundColor: colors.surfaceElevated },
      horzLine: { color: colors.inactive, style: LineStyle.Dashed, labelBackgroundColor: colors.surfaceElevated },
    },
  };
}
