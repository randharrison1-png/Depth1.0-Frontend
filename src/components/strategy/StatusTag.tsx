import { StatusIndicator } from "@/components/matrix";
import type { StrategyStatus } from "@/lib/data/types";

export function StrategyStatusTag({ status }: { status: StrategyStatus }) {
  return <StatusIndicator status={status === "live" ? "live" : "idle"}>{status === "live" ? "Running" : status === "paused" ? "Paused" : "Paper"}</StatusIndicator>;
}
