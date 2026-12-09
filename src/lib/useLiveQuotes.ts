"use client";

import { useEffect, useState } from "react";
import type { Quote } from "./data/types";

const RELAY = process.env.NEXT_PUBLIC_RELAY_WS_URL;
const POLL_MS = 15_000;

/**
 * Keeps quotes live.
 * With NEXT_PUBLIC_RELAY_WS_URL set, it subscribes to the relay WebSocket, which sends
 * messages like {"type":"quote","symbol":"AAPL","price":261.2} (see docs/BACKEND-API.md).
 * Without it, it polls /api/quotes every 15 seconds.
 */
export function useLiveQuotes<T extends Quote>(initial: T[]) {
  const [quotes, setQuotes] = useState(initial);

  useEffect(() => {
    const symbols = initial.map((q) => q.symbol);
    if (!symbols.length) return;

    if (RELAY) {
      const apply = (symbol: string, price: number) =>
        setQuotes((prev) =>
          prev.map((q) => {
            if (q.symbol !== symbol) return q;
            const prevClose = q.price - q.change;
            return { ...q, price, change: price - prevClose, changePct: ((price - prevClose) / prevClose) * 100 };
          }),
        );
      const ws = new WebSocket(RELAY);
      ws.onopen = () => ws.send(JSON.stringify({ type: "subscribe", symbols }));
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "quote") apply(msg.symbol, msg.price);
        } catch {
          /* ignore malformed frames */
        }
      };
      return () => ws.close();
    }

    let stopped = false;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/quotes?symbols=${encodeURIComponent(symbols.join(","))}`, { cache: "no-store" });
        if (!res.ok) return;
        const fresh: Quote[] = await res.json();
        if (stopped) return;
        const bySymbol = new Map(fresh.map((q) => [q.symbol, q]));
        setQuotes((prev) => prev.map((q) => (bySymbol.has(q.symbol) ? { ...q, ...bySymbol.get(q.symbol)!, name: q.name } : q)));
      } catch {
        /* keep the last good values */
      }
    };
    const id = setInterval(poll, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [initial]);

  return quotes;
}
