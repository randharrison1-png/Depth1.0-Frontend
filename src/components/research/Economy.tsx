import type { EconomicStat } from "@/lib/data/research";

const MONTH = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" });

export function EconomyStats({ stats }: { stats: EconomicStat[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => {
          const delta = s.previous === null ? null : s.value - s.previous;
          return (
            <div key={s.label} className="flex flex-col gap-1">
              <span className="label">{s.label}</span>
              <span className="display-metric text-2xl">
                {s.value.toFixed(2)}
                {s.unit}
              </span>
              <span className="numeric-data text-[11px] text-secondary">
                {MONTH.format(new Date(`${s.date}T00:00:00Z`))}
                {delta !== null && ` · ${delta >= 0 ? "+" : ""}${delta.toFixed(2)} vs prior`}
              </span>
            </div>
          );
        })}
      </div>
      <p className="label">Source · Alpha Vantage · refreshed daily</p>
    </div>
  );
}
