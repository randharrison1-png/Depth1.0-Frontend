import { Metric, NotAvailable, Panel } from "@/components/matrix";
import { AllocationBar, FlowBars } from "@/components/charts/svg";
import { EquityChart } from "@/components/charts/EquityChart";
import { InvestorView } from "@/components/fund/InvestorView";
import { getFund, getInvestors, getStrategies } from "@/lib/data";
import { compactUsd, pct, usd } from "@/lib/metrics";

export const metadata = { title: "Depth1.0 · Funds" };

export default async function FundsPage() {
  const [fund, investors, strategies] = await Promise.all([getFund(), getInvestors(), getStrategies()]);
  if (!fund)
    return (
      <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
        <h1 className="label col-span-12 text-primary!">Funds</h1>
        {["AUM", "NAV / unit", "YTD", "Since inception"].map((t) => (
          <Panel key={t} className="col-span-6 lg:col-span-3">
            <span className="label">{t}</span>
            <NotAvailable />
          </Panel>
        ))}
        {["NAV per unit", "Allocation by strategy", "Capital flows", "Investor accounts"].map((t) => (
          <Panel key={t} title={t} className="col-span-12 lg:col-span-6">
            <NotAvailable what="Fund and investor data will appear once the Depth1.0 backend is connected." />
          </Panel>
        ))}
      </div>
    );
  const first = fund.nav[0].nav;
  const last = fund.nav[fund.nav.length - 1];
  const prev = fund.nav[fund.nav.length - 2];
  const ytdBase = [...fund.nav].reverse().find((p) => p.date < `${last.date.slice(0, 4)}-01-01`)?.nav ?? first;
  const totalIn = fund.flows.reduce((s, f) => s + f.subscriptions, 0);
  const totalOut = fund.flows.reduce((s, f) => s + f.redemptions, 0);
  const nameOf = (id: string) => strategies.find((s) => s.id === id);

  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <h1 className="label col-span-12 text-primary!">{fund.name} · since {fund.inceptionDate}</h1>

      <Panel className="col-span-6 lg:col-span-3"><Metric label="AUM" value={compactUsd(fund.aum)} size="lg" /></Panel>
      <Panel className="col-span-6 lg:col-span-3"><Metric label="NAV / unit" value={fund.navPerUnit.toFixed(2)} change={(last.nav / prev.nav - 1) * 100} size="lg" /></Panel>
      <Panel className="col-span-6 lg:col-span-3"><Metric label="YTD" value={pct(last.nav / ytdBase - 1)} size="lg" /></Panel>
      <Panel className="col-span-6 lg:col-span-3"><Metric label="Since inception" value={pct(last.nav / first - 1)} size="lg" /></Panel>

      <Panel title="NAV per unit" className="col-span-12 xl:col-span-8">
        <EquityChart height={300} series={[{ label: "NAV", data: fund.nav.map((p) => ({ date: p.date, value: p.nav })) }]} />
      </Panel>

      <Panel title="Allocation by strategy" className="col-span-12 xl:col-span-4">
        <AllocationBar items={fund.allocation.map((a) => ({ label: `${nameOf(a.strategyId)?.code ?? a.strategyId} · ${nameOf(a.strategyId)?.name ?? ""}`, value: a.amount }))} />
        <div className="mt-auto grid grid-cols-2 gap-3 border-t border-border pt-3">
          <Metric label="Mgmt fee" value={`${fund.fees.managementPct}%`} />
          <Metric label="Perf fee" value={`${fund.fees.performancePct}%`} />
        </div>
        <dl className="numeric-data text-[13px]">
          <div className="flex justify-between border-b border-border/60 py-1.5"><dt className="label">High-water mark</dt><dd>{fund.fees.highWaterMark.toFixed(2)}</dd></div>
          <div className="flex justify-between border-b border-border/60 py-1.5"><dt className="label">Accrued mgmt</dt><dd>{usd(fund.fees.accruedMgmt)}</dd></div>
          <div className="flex justify-between border-b border-border/60 py-1.5"><dt className="label">Accrued perf</dt><dd>{usd(fund.fees.accruedPerf)}</dd></div>
        </dl>
      </Panel>

      <Panel title="Capital flows · subscriptions up, redemptions down" className="col-span-12 xl:col-span-8 xl:self-start">
        <FlowBars data={fund.flows.map((f) => ({ label: f.month, inflow: f.subscriptions, outflow: f.redemptions }))} height={240} />
        <div className="numeric-data flex gap-6 text-xs">
          <span>IN <span className="text-positive">+{usd(totalIn)}</span></span>
          <span>OUT <span className="text-negative">-{usd(totalOut)}</span></span>
        </div>
      </Panel>

      <Panel title="Investor account" className="col-span-12 xl:col-span-4">
        <InvestorView investors={investors} navPerUnit={fund.navPerUnit} />
      </Panel>

      <Panel title="Investors" className="col-span-12 overflow-x-auto">
        <table className="numeric-data w-full min-w-[760px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border">
              {["Investor", "Joined", "Commitment", "Contributed", "Withdrawn", "Balance", "Ownership", "Return"].map((h, i) => (
                <th key={h} className={`label py-1.5 font-medium ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {investors.map((inv) => {
              const bal = inv.units * fund.navPerUnit;
              const net = inv.contributed - inv.withdrawn;
              const totalUnits = investors.reduce((s, i) => s + i.units, 0);
              return (
                <tr key={inv.id} className="border-b border-border/60 hover:bg-elevated">
                  <td className="py-1.5 font-sans">{inv.name}</td>
                  <td className="py-1.5 text-secondary">{inv.joined}</td>
                  <td className="py-1.5 text-right">{usd(inv.commitment)}</td>
                  <td className="py-1.5 text-right">{usd(inv.contributed)}</td>
                  <td className="py-1.5 text-right">{usd(inv.withdrawn)}</td>
                  <td className="py-1.5 text-right">{usd(bal)}</td>
                  <td className="py-1.5 text-right">{((inv.units / totalUnits) * 100).toFixed(1)}%</td>
                  <td className={`py-1.5 text-right ${bal < net ? "text-negative" : "text-positive"}`}>{pct(bal / net - 1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
