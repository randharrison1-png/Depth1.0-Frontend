import { formatSigned } from "@/lib/theme";

type MetricProps = {
  label: string;
  value: string;
  change?: number;
  changeSuffix?: string;
  size?: "md" | "lg";
};

/** Headline KPI in dot-matrix type, with an optional signed change below. */
export function Metric({ label, value, change, changeSuffix = "%", size = "md" }: MetricProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label">{label}</span>
      <span className={`display-metric ${size === "lg" ? "text-[clamp(1.75rem,8vw,3rem)]" : "text-[clamp(1.5rem,5vw,1.875rem)]"}`}>{value}</span>
      {change !== undefined && (
        <span className={`numeric-data text-xs ${change < 0 ? "text-negative" : "text-positive"}`}>
          {change < 0 ? "▼" : "▲"} {formatSigned(change)}
          {changeSuffix}
        </span>
      )}
    </div>
  );
}
