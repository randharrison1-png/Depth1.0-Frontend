import { fetchAir, fetchEconomy, fetchGeopolitics, fetchLabor, fetchLiveShips, fetchSatellite, fetchWeather, imageryUrl } from "@/lib/globe/feeds";
import { IMAGERY, type ImageryId } from "@/lib/globe/layers";

/**
 * Live globe layers. Responses are cached on Vercel's CDN (s-maxage) so the free
 * upstream feeds see one request per interval, however many tabs are open.
 */
const HANDLERS: Record<string, { run: () => Promise<unknown>; maxAge: number }> = {
  ships: { run: fetchLiveShips, maxAge: 60 },
  weather: { run: fetchWeather, maxAge: 900 },
  satellite: { run: fetchSatellite, maxAge: 1800 },
  economy: { run: fetchEconomy, maxAge: 6 * 3600 },
  geopolitics: { run: fetchGeopolitics, maxAge: 900 },
  labor: { run: fetchLabor, maxAge: 900 },
  air: { run: fetchAir, maxAge: 180 },
};

export async function GET(request: Request, ctx: RouteContext<"/api/globe/[layer]">) {
  const { layer } = await ctx.params;

  if (layer === "imagery") {
    const id = new URL(request.url).searchParams.get("id") as ImageryId | null;
    if (!id || !(id in IMAGERY)) return new Response("Unknown imagery id", { status: 400 });
    const upstream = await fetch(imageryUrl(id), { signal: AbortSignal.timeout(25000), cache: "no-store" }).catch(() => null);
    const type = upstream?.headers.get("content-type") ?? "";
    if (!upstream?.ok || !type.startsWith("image/")) return new Response("Imagery unavailable", { status: 502 });
    return new Response(upstream.body, {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400" },
    });
  }

  const h = HANDLERS[layer];
  if (!h) return Response.json({ error: "Unknown layer" }, { status: 404 });
  const body = await h.run();
  // ?summary=1 returns counts and one sample item, for health checks.
  if (new URL(request.url).searchParams.has("summary")) {
    const b = body as { points?: unknown[]; ships?: unknown[]; headlines?: unknown[]; error?: string; updated?: string; source?: string };
    const list = b.points ?? b.ships ?? [];
    return Response.json({ count: list.length, headlines: b.headlines?.length, error: b.error, updated: b.updated, source: b.source, sample: list[0], firstHeadline: b.headlines?.[0] });
  }
  const failed = typeof body === "object" && body !== null && "error" in body && (body as { error?: string }).error;
  return Response.json(body, {
    headers: {
      // Cache failures briefly so a rate-limited feed can recover.
      "Cache-Control": `public, max-age=30, s-maxage=${failed ? 60 : h.maxAge}, stale-while-revalidate=${h.maxAge * 4}`,
    },
  });
}

export const maxDuration = 60;
