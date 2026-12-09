const ET = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const DAY = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });

/** Unix seconds to "Dec 8, 14:05" in New York time. */
export const etTime = (unix: number) => ET.format(new Date(unix * 1000));
/** "2026-12-10" to "Thu, Dec 10". */
export const shortDay = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));
export const fixed = (v: number | null | undefined, digits = 2, suffix = "") => (v === null || v === undefined ? "--" : `${v.toFixed(digits)}${suffix}`);
export const signed = (v: number | null | undefined, digits = 1, suffix = "%") =>
  v === null || v === undefined ? "--" : `${v >= 0 ? "+" : ""}${v.toFixed(digits)}${suffix}`;
export const tone = (v: number | null | undefined) => (v === null || v === undefined ? "" : v < 0 ? "text-negative" : "text-positive");
/** "bmo" / "amc" / "pre-market" to a short label. */
export const sessionLabel = (t?: string) =>
  !t ? "" : /bmo|pre/i.test(t) ? "Before open" : /amc|post/i.test(t) ? "After close" : /dmh/i.test(t) ? "During hours" : "";
