type DotLineProps = {
  data: number[];
  width?: number;
  height?: number;
  /** Dots for compact widgets, solid for detailed charts (spec 5.2). */
  variant?: "dots" | "solid";
  /** Halftone/flat fill below the line for equity curves (spec 5.3). */
  area?: boolean;
  color?: string;
  className?: string;
};

/**
 * Minimal SVG line/sparkline. Points are joined linearly, never smoothed.
 * Placeholder until a charting library is chosen; it follows the same visual rules.
 */
export function DotLine({ data, width = 120, height = 32, variant = "dots", area = false, color = "var(--text-primary)", className = "" }: DotLineProps) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pad = 2;
  const x = (i: number) => pad + (i / (data.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / (max - min || 1)) * (height - pad * 2);
  const points = data.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const id = `ht-${data.length}-${Math.round(data[0] * 100)}-${width}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" className={className} aria-hidden>
      {area && (
        <>
          <defs>
            <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse">
              <rect x="1" y="1" width="1" height="1" fill="var(--inactive)" />
            </pattern>
          </defs>
          <polygon points={`${x(0)},${height} ${points} ${x(data.length - 1)},${height}`} fill={`url(#${id})`} />
        </>
      )}
      {variant === "solid" ? (
        <polyline points={points} fill="none" stroke={color} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      ) : (
        data.map((v, i) => <rect key={i} x={x(i) - 0.75} y={y(v) - 0.75} width="1.5" height="1.5" fill={color} />)
      )}
    </svg>
  );
}
