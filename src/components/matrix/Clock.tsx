"use client";

import { useEffect, useState } from "react";

/** Live market clock in New York time. Renders blank until mounted to avoid hydration mismatch. */
export function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const text = now
    ? now.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour12: false })
    : "--:--:--";
  return <span className="numeric-data hidden whitespace-nowrap text-sm text-primary sm:inline" suppressHydrationWarning>{text} ET</span>;
}
