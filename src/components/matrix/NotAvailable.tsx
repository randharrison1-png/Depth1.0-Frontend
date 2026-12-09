/** Placeholder for data that only the Depth1.0 backend can provide. */
export function NotAvailable({ what, className = "" }: { what?: string; className?: string }) {
  return (
    <div className={`flex flex-col items-start gap-1 ${className}`}>
      <span className="display-metric text-2xl text-inactive">N/A</span>
      {what && <span className="text-xs text-secondary">{what}</span>}
    </div>
  );
}
