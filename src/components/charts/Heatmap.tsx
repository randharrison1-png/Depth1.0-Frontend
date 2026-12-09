import Link from "next/link";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import type { HeatmapStock } from "@/lib/data/types";

/**
 * Market heat map (spec 5.8): tiles sized by market cap, grouped by sector.
 * Gains brighten toward white, losses deepen toward signal red.
 */
export function tileColor(changePct: number) {
  const t = Math.min(Math.abs(changePct) / 3, 1);
  if (changePct >= 0) {
    // #222222 -> #E8E8E8
    const v = Math.round(0x22 + t * (0xe8 - 0x22));
    return { bg: `rgb(${v},${v},${v})`, fg: v > 0x90 ? "#101010" : "#E8E8E8" };
  }
  // #381C1C -> #E32B2B
  const r = Math.round(0x38 + t * (0xe3 - 0x38));
  const g = Math.round(0x1c + t * (0x2b - 0x1c));
  return { bg: `rgb(${r},${g},${g})`, fg: "#E8E8E8" };
}

type Node = { name: string; children?: Node[]; stock?: HeatmapStock; value?: number };

export function Heatmap({ stocks, width = 1200, height = 620 }: { stocks: HeatmapStock[]; width?: number; height?: number }) {
  const sectors = new Map<string, HeatmapStock[]>();
  stocks.forEach((s) => sectors.set(s.sector, [...(sectors.get(s.sector) ?? []), s]));
  const root = hierarchy<Node>({
    name: "root",
    children: [...sectors].map(([name, list]) => ({ name, children: list.map((s) => ({ name: s.symbol, stock: s, value: s.marketCap })) })),
  })
    .sum((d) => d.value ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const laid = treemap<Node>().tile(treemapSquarify).size([width, height]).paddingInner(1).paddingTop((d) => (d.depth === 1 ? 16 : 0))(root);
  const pctX = (v: number) => `${(v / width) * 100}%`;
  const pctY = (v: number) => `${(v / height) * 100}%`;

  return (
    <div className="relative w-full bg-background" style={{ aspectRatio: `${width} / ${height}` }}>
      {laid.children?.map((sector) => (
        <div
          key={sector.data.name}
          className="absolute"
          style={{ left: pctX(sector.x0), top: pctY(sector.y0), width: pctX(sector.x1 - sector.x0), height: pctY(sector.y1 - sector.y0) }}
        >
          <span className="label absolute left-1 top-0.5 truncate text-[10px]!" style={{ maxWidth: "95%" }}>
            {sector.data.name}
          </span>
        </div>
      ))}
      {laid.leaves().map((leaf) => {
        const s = leaf.data.stock!;
        const w = leaf.x1 - leaf.x0;
        const h = leaf.y1 - leaf.y0;
        const { bg, fg } = tileColor(s.changePct);
        const big = w > 70 && h > 44;
        const fits = w > 34 && h > 22;
        return (
          <Link
            key={s.symbol}
            href={`/markets/${encodeURIComponent(s.symbol)}`}
            title={`${s.name} · ${s.changePct >= 0 ? "+" : ""}${s.changePct.toFixed(2)}%`}
            className="absolute flex flex-col items-center justify-center overflow-hidden outline-offset-[-1px] hover:outline hover:outline-1 hover:outline-primary"
            style={{ left: pctX(leaf.x0), top: pctY(leaf.y0), width: pctX(w), height: pctY(h), background: bg, color: fg }}
          >
            {fits && <span className={`ticker leading-none ${big ? "text-sm" : "text-[10px]"}`}>{s.symbol}</span>}
            {big && (
              <span className="numeric-data mt-1 text-[11px] leading-none">
                {s.changePct >= 0 ? "+" : ""}
                {s.changePct.toFixed(2)}%
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

/** Legend strip for the heat map scale. */
export function HeatmapLegend() {
  const steps = [-3, -2, -1, 0, 1, 2, 3];
  return (
    <div className="flex items-center gap-px">
      {steps.map((s) => {
        const { bg, fg } = tileColor(s);
        return (
          <span key={s} className="numeric-data grid h-5 w-10 place-items-center text-[10px]" style={{ background: bg, color: fg }}>
            {s > 0 ? "+" : ""}
            {s}%
          </span>
        );
      })}
    </div>
  );
}
