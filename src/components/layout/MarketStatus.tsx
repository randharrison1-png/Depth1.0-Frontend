"use client";

import { StatusIndicator } from "@/components/matrix";
import { nyseState } from "@/lib/marketHours";
import { useNow } from "@/lib/useNow";

export function MarketStatus() {
  const now = useNow();
  if (!now) return <StatusIndicator status="idle">Market</StatusIndicator>;
  const s = nyseState(now);
  return <StatusIndicator status={s.open ? "live" : "idle"}>{s.open ? "Market open" : "Market closed"}</StatusIndicator>;
}
