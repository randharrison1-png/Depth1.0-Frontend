import { NotAvailable, Panel } from "@/components/matrix";
import { getAlerts } from "@/lib/data";

export const metadata = { title: "Depth1.0 · Alerts" };

export default async function AlertsPage() {
  const { rules, events } = await getAlerts();
  return (
    <div className="grid grid-cols-12 gap-[var(--grid-gap)] p-[var(--grid-gap)]">
      <h1 className="label col-span-12 text-primary!">Alerts</h1>

      <Panel title="Recent alerts" className="col-span-12 xl:col-span-7">
        {!events.length && <NotAvailable what="Alerts will appear once the Depth1.0 backend is connected." />}
        <ol className="log flex flex-col">
          {events.map((e) => (
            <li key={e.id} className="flex gap-4 border-b border-border/60 py-2">
              <span className="shrink-0 text-secondary">{e.time.slice(0, 16).replace("T", " ")}</span>
              <span className="w-20 shrink-0 uppercase text-secondary">{e.kind}</span>
              <span className={e.critical ? "text-signal" : ""}>{e.message}</span>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="Rules" className="col-span-12 xl:col-span-5">
        {!rules.length && <NotAvailable what="Alert rules are stored by the backend." />}
        <table className={`w-full border-collapse text-[13px] ${rules.length ? "" : "hidden"}`}>
          <thead>
            <tr className="border-b border-border">
              {["Type", "Target", "Condition", "On"].map((h, i) => (
                <th key={h} className={`label py-1.5 font-medium ${i === 3 ? "text-right" : "text-left"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.id} className="border-b border-border/60">
                <td className="numeric-data py-1.5 uppercase text-secondary">{r.kind}</td>
                <td className="ticker py-1.5">{r.target}</td>
                <td className="py-1.5">{r.condition}</td>
                <td className="py-1.5 text-right">
                  <span className={`inline-block size-2 rounded-full! ${r.enabled ? "bg-primary" : "bg-inactive"}`} aria-label={r.enabled ? "Enabled" : "Disabled"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-secondary">Rules will be stored and evaluated by the backend, which pushes new alerts over the live WebSocket.</p>
      </Panel>
    </div>
  );
}
