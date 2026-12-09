"use client";

import { useState } from "react";
import { IMAGERY, type ImageryId, LAYERS } from "@/lib/globe/layers";
import type { LayerId } from "@/lib/globe/types";
import type { LayerStatus } from "./useGlobeLayers";

const MODE_TAG = { live: "LIVE", imagery: "SAT" } as const;
// Text-style symbols (U+FE0E stops them turning into colour emoji) that echo the globe icons.
const LAYER_CHAR: Record<LayerId, string> = {
  ships: "▲",
  weather: "☁\uFE0E",
  drought: "◌",
  geopolitics: "⚠\uFE0E",
  air: "✈\uFE0E",
  economy: "▮",
  satellite: "✹",
  labor: "⚙\uFE0E",
};

type Props = {
  enabled: Set<LayerId>;
  onToggle: (id: LayerId) => void;
  status: Partial<Record<LayerId, LayerStatus>>;
  backdrop: ImageryId | null;
  onBackdrop: (id: ImageryId | null) => void;
};

function ago(iso?: string) {
  if (!iso) return "";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  return m < 1 ? "now" : m < 120 ? `${m}m ago` : `${Math.round(m / 60)}h ago`;
}

/** The 15 data layers as a terminal-style toggle list over the globe. */
export function LayerPanel({ enabled, onToggle, status, backdrop, onBackdrop }: Props) {
  const [open, setOpen] = useState(true);
  const [info, setInfo] = useState<LayerId | null>(null);

  return (
    <div className="pointer-events-auto z-10 flex min-h-0 w-[300px] max-w-full flex-col self-start border border-border bg-background/95">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="label flex h-8 shrink-0 cursor-pointer items-center justify-between px-2.5 hover:text-primary">
        <span>Data layers · {enabled.size} on</span>
        <span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      {open && (
        <>
          <ul className="min-h-0 overflow-y-auto border-t border-border">
            {LAYERS.map((l) => {
              const on = enabled.has(l.id);
              const st = status[l.id];
              const err = on && st?.state === "error";
              return (
                <li key={l.id} className="border-b border-border/60">
                  <div className="flex items-center">
                    <button
                      onClick={() => onToggle(l.id)}
                      aria-pressed={on}
                      className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left text-[12px] ${on ? "text-primary" : "text-secondary hover:text-primary"}`}
                    >
                      <span className={`grid size-3.5 shrink-0 place-items-center border text-[9px] leading-none ${on ? "border-inverted bg-inverted text-on-inverted" : "border-inactive"}`} aria-hidden>
                        {on ? "✓" : ""}
                      </span>
                      <span className="w-3 shrink-0 text-center text-[10px]" style={{ color: l.tone }} aria-hidden>
                        {LAYER_CHAR[l.id]}
                      </span>
                      <span className="truncate">{l.name}</span>
                    </button>
                    <span className={`numeric-data shrink-0 px-1 text-[10px] ${err ? "text-signal" : "text-secondary"}`}>
                      {on && st?.state === "loading" ? "…" : on && l.mode !== "imagery" && st ? st.count.toLocaleString() : ""}
                    </span>
                    <button
                      onClick={() => setInfo((i) => (i === l.id ? null : l.id))}
                      aria-label={`About ${l.name}`}
                      className={`numeric-data w-10 shrink-0 cursor-pointer border-l border-border/60 py-1.5 text-[10px] hover:text-primary ${l.mode === "live" ? "text-primary" : "text-secondary"} ${err ? "text-signal!" : ""}`}
                    >
                      {MODE_TAG[l.mode]}
                    </button>
                  </div>
                  {info === l.id && (
                    <div className="bg-surface px-2.5 py-2 text-[11px] leading-snug text-secondary">
                      <p className="text-primary">{l.shows}</p>
                      <p className="mt-1">Futures: {l.futures}</p>
                      <p>Source: {st?.source ?? l.source}</p>
                      <p>Updates: {l.cadence}{on && st?.updated ? ` · last ${ago(st.updated)}` : ""}</p>
                      {st?.error && <p className="text-signal">Feed issue: {st.error}</p>}
                    </div>
                  )}
                  {l.id === "satellite" && on && (
                    <div className="flex flex-wrap gap-px px-2.5 pb-2">
                      {(["lights", "ndvi", "rain"] as ImageryId[]).map((id) => (
                        <button
                          key={id}
                          onClick={() => onBackdrop(backdrop === id ? null : id)}
                          aria-pressed={backdrop === id}
                          className={`label h-6 cursor-pointer border px-1.5 text-[10px] ${backdrop === id ? "border-inverted bg-inverted text-on-inverted!" : "border-border bg-surface hover:text-primary"}`}
                        >
                          {IMAGERY[id].label}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="shrink-0 px-2.5 py-1.5 text-[10px] text-secondary">LIVE = free live feed · SAT = NASA satellite image. Red = hazard or disruption. Icons: plane, storm, flood, volcano, fire, quake, thermometer (weather site), warning (news), gear (strike), bars (economy). Hover a marker for its name, click for details.</p>
        </>
      )}
    </div>
  );
}
