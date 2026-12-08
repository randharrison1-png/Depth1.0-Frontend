// Temporary: checks which free data feeds answer from Vercel. Removed before review.
const URLS: Record<string, string> = {
  gdacs: "https://www.gdacs.org/gdacsapi/api/events/geteventlist/MAP?eventlist=TC;FL;DR;WF;EQ;VO",
  eonet: "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=3",
  gdelt: "https://api.gdeltproject.org/api/v2/doc/doc?query=strike%20port&mode=artlist&format=json&maxrecords=3&timespan=24h",
  gdeltgeo: "https://api.gdeltproject.org/api/v2/geo/geo?query=strike&format=GeoJSON&timespan=24h",
  opensky: "https://opensky-network.org/api/states/all?lamin=40&lomin=-75&lamax=41&lomax=-73",
  worldbank: "https://api.worldbank.org/v2/country/all/indicator/FP.CPI.TOTL.ZG?format=json&mrnev=1&per_page=3",
  nhc: "https://www.nhc.noaa.gov/CurrentStorms.json",
  digitraffic: "https://meri.digitraffic.fi/api/ais/v1/locations?from=" + (Date.now() - 600000),
  nws: "https://api.weather.gov/alerts/active?limit=1",
  openmeteo: "https://api.open-meteo.com/v1/forecast?latitude=40,50&longitude=-90,10&current=temperature_2m",
  usdm: "https://droughtmonitor.unl.edu/data/json/usdm_current.json",
  airplaneslive: "https://api.airplanes.live/v2/point/40/-74/50",
  adsblol: "https://api.adsb.lol/v2/point/40/-74/50",
  pelyr: "https://api.pelyr.com/v1/vessels?bbox=0,50,10,55",
  usgs: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",
  gibs: "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=VIIRS_Black_Marble&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=512&HEIGHT=256&FORMAT=image/jpeg",
  firms: "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv",
  kystverket: "https://kystdatahuset.no/ws/api/ais/positions/latest",
  eia: "https://api.eia.gov/v2/",
};
export async function GET() {
  const out: Record<string, unknown> = {};
  await Promise.all(
    Object.entries(URLS).map(async ([k, u]) => {
      try {
        const r = await fetch(u, { headers: { "User-Agent": "depth1-dashboard", Accept: "application/json,*/*" }, signal: AbortSignal.timeout(12000), cache: "no-store" });
        const ct = r.headers.get("content-type") ?? "";
        const buf = await r.arrayBuffer();
        out[k] = { status: r.status, ct, bytes: buf.byteLength, head: ct.startsWith("image") ? "" : new TextDecoder().decode(buf.slice(0, 900)) };
      } catch (e) {
        out[k] = { error: String(e) };
      }
    }),
  );
  return Response.json(out);
}
