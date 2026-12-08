/**
 * Small SVG charts that follow the MATRIX chart rules (spec sections 5 and 6).
 * All are server-renderable: no hooks, no client JavaScript.
 */
import { tileColor } from "./Heatmap";

/** Drawdown (5.10): inverted area from zero, muted red fill, thin red outline, dashed risk threshold. */
export function DrawdownChart({ values, threshold = -0.1, height = 120 }: { values: number[]; threshold?: number; height?: number }) {
  const width = 600;
  const min = Math.min(...values, threshold * 1.2);
  const x = (i: number) => (i / Math.max(values.length - 1, 1)) * width;
  const y = (v: number) => (v / min) * (height - 4);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Drawdown chart">
      <line x1="0" x2={width} y1="0.5" y2="0.5" stroke="var(--inactive)" vectorEffect="non-scaling-stroke" />
      <polygon points={`0,0 ${pts} ${width},0`} fill="var(--muted-red)" />
      <polyline points={pts} fill="none" stroke="var(--signal-red)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <line x1="0" x2={width} y1={y(threshold)} y2={y(threshold)} stroke="var(--text-secondary)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Histogram (5.12): adjacent bins, negative bins muted red, most frequent bin white, zero line. */
export function Histogram({ values, bins = 31, height = 120 }: { values: number[]; bins?: number; height?: number }) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
  const counts = new Array(bins).fill(0);
  values.forEach((v) => {
    const idx = Math.min(bins - 1, Math.floor(((v + span) / (2 * span)) * bins));
    counts[idx]++;
  });
  const max = Math.max(...counts);
  const modeIdx = counts.indexOf(max);
  return (
    <div className="relative flex items-end gap-px" style={{ height }} role="img" aria-label="Return distribution">
      <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-inactive" aria-hidden />
      {counts.map((c, i) => {
        const center = -span + ((i + 0.5) / bins) * 2 * span;
        return (
          <div
            key={i}
            className={`flex-1 ${i === modeIdx ? "bg-primary" : center < 0 ? "bg-muted-red" : "bg-inactive"}`}
            style={{ height: `${(c / max) * 100}%` }}
            title={`${(center * 100).toFixed(2)}%: ${c}`}
          />
        );
      })}
    </div>
  );
}

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** Monthly returns grid: year rows by month columns, cells shaded like the heat map. */
export function MonthlyReturns({ data }: { data: Map<number, Map<number, number>> }) {
  const years = [...data.keys()].sort((a, b) => b - a);
  return (
    <table className="numeric-data w-full table-fixed border-collapse text-[11px]">
      <thead>
        <tr>
          <th className="label w-12 py-1 text-left font-medium">Year</th>
          {MONTHS.map((m, i) => (
            <th key={i} className="label py-1 text-center font-medium">{m}</th>
          ))}
          <th className="label w-16 py-1 text-right font-medium">Year</th>
        </tr>
      </thead>
      <tbody>
        {years.map((y) => {
          const months = data.get(y)!;
          const total = [...months.values()].reduce((acc, r) => acc * (1 + r), 1) - 1;
          return (
            <tr key={y}>
              <td className="py-px text-secondary">{y}</td>
              {MONTHS.map((_, i) => {
                const r = months.get(i + 1);
                if (r === undefined) return <td key={i} className="border border-background bg-surface" />;
                const { bg, fg } = tileColor(r * 100 * 0.6);
                return (
                  <td key={i} className="h-7 border border-background text-center" style={{ background: bg, color: fg }} title={`${(r * 100).toFixed(2)}%`}>
                    {(r * 100).toFixed(1)}
                  </td>
                );
              })}
              <td className={`py-px text-right ${total < 0 ? "text-negative" : "text-positive"}`}>
                {total >= 0 ? "+" : ""}
                {(total * 100).toFixed(1)}%
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Horizontal segmented allocation bar (5.7, strict rectangular variant) with direct labels. */
export function AllocationBar({ items }: { items: { label: string; value: number }[] }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  const shades = ["#E8E8E8", "#BBBBBB", "#999999", "#777777", "#555555", "#333333"];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-6 gap-px">
        {items.map((it, i) => (
          <div key={it.label} style={{ width: `${(it.value / total) * 100}%`, background: shades[i % shades.length] }} title={it.label} />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-2 text-xs">
            <span className="size-2.5 shrink-0" style={{ background: shades[i % shades.length] }} aria-hidden />
            <span className="truncate">{it.label}</span>
            <span className="numeric-data ml-auto text-secondary">{((it.value / total) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Correlation matrix: square grayscale cells with coefficients. */
export function CorrelationMatrix({ labels, matrix }: { labels: string[]; matrix: number[][] }) {
  return (
    <table className="numeric-data w-full table-fixed border-collapse text-[11px]">
      <thead>
        <tr>
          <th className="w-12" />
          {labels.map((l) => (
            <th key={l} className="label py-1 text-center font-medium">{l}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {matrix.map((row, i) => (
          <tr key={labels[i]}>
            <th className="label pr-2 text-left font-medium">{labels[i]}</th>
            {row.map((v, j) => {
              const g = Math.round(0x22 + Math.abs(v) * (0xe8 - 0x22));
              return (
                <td
                  key={j}
                  className="aspect-square border border-background text-center"
                  style={{ background: v < 0 ? "var(--muted-red)" : `rgb(${g},${g},${g})`, color: g > 0x90 && v >= 0 ? "#101010" : "#E8E8E8" }}
                >
                  {v.toFixed(2)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Paired in/out bars around a zero baseline (spec 5.6 geometry) for capital flows. */
export function FlowBars({ data, height = 140 }: { data: { label: string; inflow: number; outflow: number }[]; height?: number }) {
  const max = Math.max(...data.flatMap((d) => [d.inflow, d.outflow]), 1);
  const half = height / 2;
  return (
    <div className="flex flex-col gap-1">
      <div className="relative flex gap-0.5" style={{ height }}>
        <div className="absolute inset-x-0 top-1/2 h-px bg-inactive" aria-hidden />
        {data.map((d) => (
          <div key={d.label} className="relative flex-1" title={`${d.label}: +${d.inflow.toLocaleString()} / -${d.outflow.toLocaleString()}`}>
            <div className="absolute inset-x-0 bg-positive" style={{ bottom: half, height: (d.inflow / max) * (half - 2) }} />
            <div className="absolute inset-x-0 bg-negative" style={{ top: half, height: (d.outflow / max) * (half - 2) }} />
          </div>
        ))}
      </div>
      <div className="numeric-data flex justify-between text-[10px] text-secondary">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}
