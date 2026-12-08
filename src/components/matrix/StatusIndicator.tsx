type Status = "live" | "idle" | "critical";

const dot: Record<Status, string> = {
  live: "bg-primary",
  idle: "bg-inactive",
  critical: "bg-signal animate-[matrix-pulse_1s_linear_infinite]",
};

/** Rectangular status label with a round indicator dot. Never a pill badge. */
export function StatusIndicator({ status, children }: { status: Status; children: string }) {
  return (
    <span className="inline-flex items-center gap-2 border border-border px-2 py-1">
      <span className={`size-1.5 rounded-full! ${dot[status]}`} aria-hidden />
      <span className="label whitespace-nowrap text-primary!">{children}</span>
    </span>
  );
}
