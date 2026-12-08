/**
 * MATRIX tokens for code that cannot read CSS variables directly,
 * such as canvas or WebGL chart libraries. Keep in sync with src/styles/tokens.css.
 */
export const colors = {
  background: "#101010",
  surface: "#171717",
  surfaceElevated: "#222222",
  border: "#333333",
  inactive: "#555555",
  textSecondary: "#999999",
  textPrimary: "#E8E8E8",
  surfaceInverted: "#F5F5F5",
  signalRed: "#E32B2B",
  mutedRed: "#381C1C",
} as const;

export type ColorMode = "matrix" | "classic";

/** Chart conventions from spec sections 5 and 6. */
export function chartTheme(mode: ColorMode = "matrix") {
  return {
    background: colors.surface,
    grid: colors.border,
    gridStyle: "dotted" as const,
    axisText: colors.textSecondary,
    axisFont: "IBM Plex Mono, monospace",
    positive: mode === "classic" ? "#2FBF71" : colors.textPrimary,
    negative: colors.signalRed,
    neutral: colors.inactive,
    candleUp: { body: colors.textPrimary, wick: colors.textPrimary },
    candleDown: { body: colors.surfaceElevated, border: colors.textPrimary, wick: colors.textPrimary },
    drawdown: { fill: colors.mutedRed, line: colors.signalRed },
    /** Grayscale ramp for allocation rings and multi-series lines. */
    series: [colors.textPrimary, colors.textSecondary, colors.inactive, colors.border],
    lineInterpolation: "linear" as const, // never smooth financial data
  };
}

/** Signed number formatting: positives get an explicit plus sign. */
export function formatSigned(value: number, digits = 2): string {
  const s = Math.abs(value).toFixed(digits);
  return value > 0 ? `+${s}` : value < 0 ? `-${s}` : s;
}
