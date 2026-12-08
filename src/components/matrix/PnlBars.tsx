/** Profit and loss bars around a zero baseline (spec 5.6): profits up in white, losses down in red. */
export function PnlBars({ data, height = 96 }: { data: number[]; height?: number }) {
  const maxAbs = Math.max(...data.map(Math.abs), 1);
  const half = height / 2;
  return (
    <div className="relative flex items-center gap-0.5" style={{ height }}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-inactive" aria-hidden />
      {data.map((v, i) => {
        const h = (Math.abs(v) / maxAbs) * (half - 2);
        return (
          <div key={i} className="relative flex-1" style={{ height }}>
            <div
              className={`absolute inset-x-0 ${v >= 0 ? "bg-positive" : "bg-negative"}`}
              style={v >= 0 ? { bottom: half, height: h } : { top: half, height: h }}
            />
          </div>
        );
      })}
    </div>
  );
}
