"use client";

import { useEffect, useState } from "react";
import type { Quote } from "./data/types";

const RELAY = process.env.NEXT_PUBLIC_RELAY_WS_URL;

/**
 * Keeps quotes live.
 * With NEXT_PUBLIC_RELAY_WS_URL set, it subscribes to the relay WebSocket, which sends
 * messages like {"type":"quote","symbol":"AAPL","price":261.2} (see docs/BACKEND-API.md).
 * Without it, prices drift a little every few seconds so the page shows how live updates look.
 */
export function useLiveQuotes(initial: Quote[]) {
  const [quotes, setQuotes] = useState(initial);

  useEffect(() => {
    const apply = (symbol: string, price: number) =>
      setQuotes((prev) =>
        prev.map((q) => {
          if (q.symbol !== symbol) return q;
          const prevClose = q.price - q.change;
          return { ...q, price, change: price - prevClose, changePct: ((price - prevClose) / prevClose) * 100, intraday: [...q.intraday.slice(1), price] };
        }),
      );

    if (RELAY) {
      const ws = new WebSocket(RELAY);
      ws.onopen = () => ws.send(JSON.stringify({ type: "subscribe", symbols: initial.map((q) => q.symbol) }));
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

    const id = setInterval(() => {
      setQuotes((prev) =>
        prev.map((q) => {
          if (Math.random() > 0.35) return q;
          const price = q.price * (1 + (Math.random() - 0.5) * 0.0016);
          const prevClose = q.price - q.change;
          return { ...q, price, change: price - prevClose, changePct: ((price - prevClose) / prevClose) * 100 };
        }),
      );
    }, 2000);
    return () => clearInterval(id);
  }, [initial]);

  return quotes;
}
