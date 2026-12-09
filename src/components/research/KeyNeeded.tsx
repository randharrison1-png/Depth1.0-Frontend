/** Shown where a free API key has not been added in Vercel yet. */
export function KeyNeeded({ what, env, signup }: { what: string; env: string; signup: string }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="display-metric text-2xl text-inactive">N/A</span>
      <span className="text-xs text-secondary">
        {what} needs a free key. Add <code className="numeric-data text-primary">{env}</code> in Vercel ({signup}).
      </span>
    </div>
  );
}
