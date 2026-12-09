/**
 * Worldwide live AIS from aisstream.io. Their API is a WebSocket stream, so each
 * request listens for a short window and returns what it heard. Positions and ship
 * details are also kept in memory between requests on a warm server, so the fleet
 * fills in over a few minutes: ship type and destination are only broadcast about
 * every 6 minutes, while positions come every few seconds.
 *
 * Needs AISSTREAM_API_KEY. The key stays on the server.
 */
import type { LiveShip } from "./feeds";

const URL = "wss://stream.aisstream.io/v0/stream";
const LISTEN_MS = 20_000;
const KEEP_MS = 30 * 60_000;

type Static = { name: string; imo: string; shipType: number; destination: string; draughtM: number | null };
type Position = { mmsi: string; name: string; lat: number; lng: number; sog: number; cog: number; heading: number; navStat: number; time: number };

const statics = new Map<string, Static>();
const positions = new Map<string, Position>();

type Msg = {
  MessageType: string;
  MetaData: { MMSI: number; ShipName?: string; latitude: number; longitude: number; time_utc: string };
  Message: {
    PositionReport?: { Cog: number; Sog: number; TrueHeading: number; NavigationalStatus: number; Latitude: number; Longitude: number };
    ShipStaticData?: { Name: string; ImoNumber: number; Type: number; Destination: string; MaximumStaticDraught: number };
  };
};

function parseTime(s: string) {
  // "2026-12-09 00:24:36.318353 +0000 UTC"
  const t = Date.parse(s.slice(0, 23).replace(" ", "T") + "Z");
  return Number.isFinite(t) ? t : Date.now();
}

function take(m: Msg) {
  const mmsi = String(m.MetaData.MMSI);
  const p = m.Message.PositionReport;
  if (p) {
    if (Math.abs(p.Latitude) > 90 || Math.abs(p.Longitude) > 180) return;
    positions.set(mmsi, {
      mmsi,
      name: (m.MetaData.ShipName || "").trim(),
      lat: p.Latitude,
      lng: p.Longitude,
      sog: p.Sog >= 102.3 ? 0 : p.Sog,
      cog: p.Cog >= 360 ? 0 : p.Cog,
      heading: p.TrueHeading,
      navStat: p.NavigationalStatus,
      time: parseTime(m.MetaData.time_utc),
    });
  }
  const s = m.Message.ShipStaticData;
  if (s) {
    statics.set(mmsi, {
      name: (s.Name || "").trim(),
      imo: s.ImoNumber ? String(s.ImoNumber) : "",
      shipType: s.Type,
      destination: (s.Destination || "").trim(),
      draughtM: s.MaximumStaticDraught || null,
    });
  }
}

function listen(key: string): Promise<number> {
  return new Promise((resolve, reject) => {
    let count = 0;
    let settled = false;
    const ws = new WebSocket(URL);
    ws.binaryType = "arraybuffer";
    const done = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {}
      if (err && count === 0) reject(err);
      else resolve(count);
    };
    const timer = setTimeout(() => done(), LISTEN_MS);
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          APIKey: key,
          BoundingBoxes: [[[-90, -180], [90, 180]]],
          FilterMessageTypes: ["PositionReport", "ShipStaticData"],
        }),
      );
    ws.onmessage = (ev) => {
      try {
        const text = typeof ev.data === "string" ? ev.data : new TextDecoder().decode(ev.data as ArrayBuffer);
        const m = JSON.parse(text) as Msg & { error?: string };
        if (m.error) return done(new Error(`aisstream: ${m.error}`));
        take(m);
        count++;
      } catch {}
    };
    ws.onerror = () => done(new Error("aisstream connection failed"));
    ws.onclose = (ev) => done(count ? undefined : new Error(`aisstream closed (${ev.code}${ev.reason ? ` ${ev.reason}` : ""})`));
  });
}

function category(t: number | undefined): LiveShip["category"] {
  if (t !== undefined && t >= 80 && t <= 89) return "tanker";
  if (t !== undefined && t >= 70 && t <= 79) return "cargo";
  return "other";
}

/** Listens to aisstream.io for a short window and returns every ship heard in the last 30 minutes. */
export async function fetchAisstream(key: string): Promise<LiveShip[]> {
  await listen(key);
  const cutoff = Date.now() - KEEP_MS;
  const ships: LiveShip[] = [];
  for (const [mmsi, p] of positions) {
    if (p.time < cutoff) {
      positions.delete(mmsi);
      continue;
    }
    const s = statics.get(mmsi);
    const cat = category(s?.shipType);
    // Ships whose type is known but is neither cargo nor tanker (fishing, tugs, passenger) are left out.
    if (cat === "other" && s && s.shipType > 0) continue;
    ships.push({
      mmsi,
      name: s?.name || p.name || `MMSI ${mmsi}`,
      imo: s?.imo ?? "",
      category: cat,
      shipType: s?.shipType ?? 0,
      lat: p.lat,
      lng: p.lng,
      sog: p.sog,
      cog: p.cog,
      heading: p.heading,
      navStat: p.navStat,
      destination: s?.destination ?? "",
      draughtM: s?.draughtM ?? null,
      time: p.time,
    });
  }
  return ships;
}
