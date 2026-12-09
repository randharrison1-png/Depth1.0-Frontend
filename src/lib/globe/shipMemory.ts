import type { LiveShip } from "./feeds";

/**
 * Optional ship memory in Supabase (free tier). Each ship fetch saves the latest real
 * report of every moving ship with a destination, and brings back ships last heard
 * 30 minutes to 24 hours ago, so ships that sail out of receiver range stay on the
 * globe at a position estimated along the lanes. Off when SUPABASE_URL is unset.
 *
 * The database exposes only two functions (save_ships, recent_ships); the table itself
 * is not readable or writable with the key.
 */
const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_ANON_KEY;

const HOLD_MS = 24 * 3600_000;
const FRESH_MS = 30 * 60_000;

async function rpc<T>(fn: string, body: unknown): Promise<T> {
  const headers: Record<string, string> = { apikey: KEY!, "Content-Type": "application/json" };
  if (KEY!.startsWith("eyJ")) headers.Authorization = `Bearer ${KEY}`;
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`supabase ${fn}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

export const shipMemoryOn = () => Boolean(URL_ && KEY);

/** Ships worth remembering: real reports of ships under way toward a destination. */
function worthSaving(s: LiveShip, now: number) {
  return !s.estimated && now - s.time <= FRESH_MS && s.sog >= 2 && s.navStat !== 1 && s.navStat !== 5 && s.destination.trim().length > 1;
}

/**
 * Saves the live ships and returns estimated positions for remembered ships that are
 * not in the live set. Never throws: on any failure it returns no extra ships.
 */
export async function rememberShips(live: Map<string, LiveShip>): Promise<{ extra: LiveShip[]; error?: string }> {
  if (!shipMemoryOn()) return { extra: [] };
  const now = Date.now();
  const toSave = [...live.values()].filter((s) => worthSaving(s, now));
  const [saved, recent] = await Promise.allSettled([
    toSave.length ? rpc<number>("save_ships", { rows: toSave }) : Promise.resolve(0),
    rpc<LiveShip[]>("recent_ships", { since_ms: now - HOLD_MS, before_ms: now - FRESH_MS }),
  ]);
  const errors = [saved, recent].filter((r) => r.status === "rejected").map((r) => String((r as PromiseRejectedResult).reason));
  if (recent.status !== "fulfilled") return { extra: [], error: errors.join("; ") };
  const { estimate } = await import("./routing");
  const extra: LiveShip[] = [];
  for (const s of recent.value) {
    if (live.has(s.mmsi)) continue;
    const e = estimate(s, now);
    if (e) extra.push(e);
  }
  return { extra, error: errors.join("; ") || undefined };
}
