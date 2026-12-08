/**
 * Simple shared-password gate. One password, set in DASHBOARD_PASSWORD.
 * The cookie holds a SHA-256 hash of the password, never the password itself.
 * If DASHBOARD_PASSWORD is not set, the gate is off (handy for local development).
 */
export const AUTH_COOKIE = "depth_gate";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function gateEnabled() {
  return Boolean(process.env.DASHBOARD_PASSWORD);
}

export async function tokenFor(password: string) {
  const data = new TextEncoder().encode(`depth1.0:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isValidToken(token: string | undefined) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) return true;
  if (!token) return false;
  return token === (await tokenFor(password));
}
