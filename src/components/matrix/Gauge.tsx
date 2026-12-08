type GaugeProps = {
  label: string;
  /** 0 to 100 */
  value: number;
  segments?: number;
  /** Turn lit segments red, e.g. when a risk limit is breached. */
  critical?: boolean;
};

/** Segmented battery-style meter (spec 5.14). Exact value shown above. */
export function Gauge({ label, value, segments = 20, critical = false }: GaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const lit = Math.round((clamped / 100) * segments);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <span className="label">{label}</span>
        <span className={`numeric-data text-sm ${critical ? "text-signal" : "text-primary"}`}>{clamped.toFixed(1)}%</span>
      </div>
      <div className="flex gap-0.5" role="meter" aria-label={label} aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
        {Array.from({ length: segments }, (_, i) => (
          <span
            key={i}
            className={`h-3 flex-1 ${i < lit ? (critical ? "bg-signal" : "bg-primary") : "bg-border"}`}
          />
        ))}
      </div>
    </div>
  );
}
