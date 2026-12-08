// Temporary: checks which free data feeds answer from Vercel. Removed before review.
const URLS: Record<string, string> = {
  gdacs: "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC;FL;DR;WF;EQ;VO&alertlevel=green;orange;red",
  gdeltgeo: "https://api.gdeltproject.org/api/v2/geo/geo?query=%22port%20strike%22&format=GeoJSON&timespan=7d",
  dtvessels: "https://meri.digitraffic.fi/api/ais/v1/vessels?from=" + (Date.now() - 3600000),
  gibscaps: "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities",
  opensky: "https://opensky-network.org/api/states/all?lamin=40&lomin=-75&lamax=41&lomax=-73",
};
export async function GET() {
  const out: Record<string, unknown> = {};
  await Promise.all(
    Object.entries(URLS).map(async ([k, u]) => {
      try {
        const r = await fetch(u, { headers: { "User-Agent": "depth1-dashboard", Accept: "application/json,*/*" }, signal: AbortSignal.timeout(25000), cache: "no-store" });
        const ct = r.headers.get("content-type") ?? "";
        const buf = await r.arrayBuffer();
        out[k] = { status: r.status, ct, bytes: buf.byteLength, head: k === "gibscaps" ? [...new TextDecoder().decode(buf).matchAll(/<Name>([^<]*(?:Soil|Moisture|NDVI|Black_Marble|Precip|Temp_Anom|Drought|Fires|IMERG|Snow)[^<]*)<\/Name>/gi)].map((m) => m[1]).join(" ") : new TextDecoder().decode(buf.slice(0, k === "dtvessels" ? 600 : 1500)) };
      } catch (e) {
        out[k] = { error: String(e) };
      }
    }),
  );
  return Response.json(out);
}

export const maxDuration = 60;
