"use client";

import { useState } from "react";
import { DotLine, Metric } from "@/components/matrix";
import type { Investor } from "@/lib/data/types";
import { pct, usd } from "@/lib/metrics";

/** Pick an investor to see their capital account. */
export function InvestorView({ investors, navPerUnit }: { investors: Investor[]; navPerUnit: number }) {
  const [id, setId] = useState(investors[0]?.id);
  const inv = investors.find((i) => i.id === id) ?? investors[0];
  if (!inv) return null;
  const balance = inv.units * navPerUnit;
  const net = inv.contributed - inv.withdrawn;
  const gain = balance - net;
  return (
    <div className="flex flex-col gap-3">
      <select
        aria-label="Investor"
        value={inv.id}
        onChange={(e) => setId(e.target.value)}
        className="h-9 border border-border bg-background px-2 text-sm text-primary outline-none focus:border-primary"
      >
        {investors.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      <Metric label="Current balance" value={usd(balance)} change={(gain / net) * 100} size="lg" />
      <DotLine data={inv.history.map((h) => h.balance)} height={56} area variant="solid" />
      <dl className="numeric-data grid grid-cols-1 text-[13px]">
        {(
          [
            ["Joined", inv.joined],
            ["Commitment", usd(inv.commitment)],
            ["Contributed", usd(inv.contributed)],
            ["Withdrawn", usd(inv.withdrawn)],
            ["Units", inv.units.toFixed(3)],
            ["Gain", `${gain >= 0 ? "+" : "-"}${usd(Math.abs(gain))}`],
            ["Return on net capital", pct(gain / net)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-border/60 py-1.5">
            <dt className="label">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
