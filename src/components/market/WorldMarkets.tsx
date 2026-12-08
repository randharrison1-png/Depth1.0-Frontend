"use client";

import { DotLine } from "@/components/matrix";
import type { WorldMarket } from "@/lib/data/types";
import { sessionState } from "@/lib/marketHours";
import { useNow } from "@/lib/useNow";

/** New York, London and Tokyo: local time, session state with countdown, and day performance. */
export function WorldMarkets({ markets }: { markets: WorldMarket[] }) {
  const now = useNow();
  return (
    <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-3">
      {markets.map((m) => {
        const s = now ? sessionState(now, m.timeZone, m.open, m.close) : null;
        return (
          <div key={m.id} className="flex flex-col gap-2 bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="ticker text-sm">{m.id}</span>
              <span className="flex items-center gap-1.5">
                <span className={`size-1.5 rounded-full! ${s?.open ? "bg-primary" : "bg-inactive"}`} aria-hidden />
                <span className="label">{s ? (s.open ? "Open" : "Closed") : "--"}</span>
              </span>
            </div>
            <span className="display-metric text-2xl" suppressHydrationWarning>
              {s?.localTime ?? "--:--:--"}
            </span>
            <span className="text-xs text-secondary">
              {m.city} · {m.exchange}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-xs">
                {m.indexName}
                {m.price !== undefined && <span className="numeric-data ml-2 text-secondary">{m.price.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>}
              </span>
              <span className={`numeric-data text-sm ${m.changePct < 0 ? "text-negative" : "text-positive"}`}>
                {m.changePct >= 0 ? "+" : ""}
                {m.changePct.toFixed(2)}%
              </span>
            </div>
            <DotLine data={m.intraday.filter((_, i) => i % 2 === 0)} height={24} color={m.changePct < 0 ? "var(--negative)" : "var(--positive)"} />
            <span className="numeric-data text-[11px] text-secondary">
              {s ? `${s.label.toUpperCase()} ${s.countdown}` : ""} · {m.open}–{m.close} LOCAL
            </span>
          </div>
        );
      })}
    </div>
  );
}
