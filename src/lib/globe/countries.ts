/**
 * Places a news headline on the globe by the country it names. Coordinates are the
 * centroid of each country's largest land polygon (world-atlas), so nothing here is
 * hand-placed.
 */
import { geoArea, geoCentroid } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import countries110m from "world-atlas/countries-110m.json";

type Geo = { type: "Polygon" | "MultiPolygon"; coordinates: number[][][] | number[][][][] };
const fc = feature(countries110m as unknown as Topology, (countries110m as unknown as Topology).objects.countries) as unknown as {
  features: { geometry: Geo; properties: { name: string } }[];
};

function center(g: Geo): [number, number] {
  if (g.type === "Polygon") return geoCentroid({ type: "Polygon", coordinates: g.coordinates as number[][][] } as never) as [number, number];
  let best: number[][][] = [];
  let bestArea = -1;
  for (const poly of g.coordinates as number[][][][]) {
    const a = geoArea({ type: "Polygon", coordinates: poly } as never);
    if (a > bestArea) {
      bestArea = a;
      best = poly;
    }
  }
  return geoCentroid({ type: "Polygon", coordinates: best } as never) as [number, number];
}

const CENTER = new Map<string, [number, number]>();
for (const f of fc.features) if (f.geometry) CENTER.set(f.properties.name, center(f.geometry));

/** Extra words that name a country in headlines: demonyms, capitals, groups. */
const ALIASES: Record<string, string[]> = {
  "United States of America": ["U.S.", "US", "USA", "United States", "American", "Washington", "Trump", "White House", "Pentagon"],
  "United Kingdom": ["UK", "U.K.", "Britain", "British", "London"],
  Russia: ["Russian", "Moscow", "Kremlin", "Putin"],
  China: ["Chinese", "Beijing"],
  Ukraine: ["Ukrainian", "Kyiv", "Kiev"],
  Iran: ["Iranian", "Tehran", "Hormuz"],
  Israel: ["Israeli"],
  Palestine: ["Gaza", "West Bank", "Hamas", "Palestinian"],
  Lebanon: ["Lebanese", "Hezbollah", "Beirut"],
  Yemen: ["Yemeni", "Houthi", "Houthis", "Red Sea"],
  "Saudi Arabia": ["Saudi", "Riyadh", "Aramco"],
  "United Arab Emirates": ["UAE", "Emirati", "Dubai", "Abu Dhabi"],
  India: ["Indian", "New Delhi"],
  Japan: ["Japanese", "Tokyo"],
  "South Korea": ["South Korean", "Seoul"],
  "North Korea": ["North Korean", "Pyongyang"],
  Taiwan: ["Taiwanese", "Taipei"],
  Germany: ["German", "Berlin"],
  France: ["French", "Paris"],
  Italy: ["Italian", "Rome"],
  Spain: ["Spanish", "Madrid"],
  Netherlands: ["Dutch", "Rotterdam", "Amsterdam"],
  Belgium: ["Belgian", "Antwerp", "Brussels"],
  Turkey: ["Turkish", "Ankara", "Istanbul", "Türkiye"],
  Syria: ["Syrian", "Damascus"],
  Iraq: ["Iraqi", "Baghdad", "Basra"],
  Venezuela: ["Venezuelan", "Caracas", "PDVSA"],
  Brazil: ["Brazilian"],
  Argentina: ["Argentine", "Argentinian"],
  Chile: ["Chilean", "Codelco"],
  Peru: ["Peruvian"],
  Mexico: ["Mexican"],
  Canada: ["Canadian", "Ottawa"],
  Australia: ["Australian", "Canberra"],
  "South Africa": ["South African"],
  Nigeria: ["Nigerian"],
  "Dem. Rep. Congo": ["DR Congo", "DRC", "Congolese", "Kinshasa"],
  Egypt: ["Egyptian", "Cairo", "Suez"],
  Libya: ["Libyan", "Tripoli"],
  Sudan: ["Sudanese", "Khartoum"],
  Poland: ["Polish", "Warsaw"],
  Norway: ["Norwegian", "Equinor"],
  Indonesia: ["Indonesian", "Jakarta"],
  Philippines: ["Philippine", "Filipino", "Manila"],
  Vietnam: ["Vietnamese", "Hanoi"],
  Pakistan: ["Pakistani", "Islamabad"],
  Qatar: ["Qatari", "Doha"],
  Kazakhstan: ["Kazakh"],
};

type Matcher = { country: string; re: RegExp };
const MATCHERS: Matcher[] = [];
for (const name of CENTER.keys()) {
  const words = [name, ...(ALIASES[name] ?? [])];
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Short all-caps codes (US, UK, UAE) must match case-sensitively; names match case-insensitively.
  const caps = esc.filter((w) => /^[A-Z.]{2,4}$/.test(w.replace(/\\/g, "")));
  const rest = esc.filter((w) => !caps.includes(w));
  if (rest.length) MATCHERS.push({ country: name, re: new RegExp(`\\b(${rest.join("|")})\\b`, "i") });
  if (caps.length) MATCHERS.push({ country: name, re: new RegExp(`(^|[^A-Za-z])(${caps.join("|")})(?![A-Za-z])`) });
}

/** Every country a headline names, with its centroid. */
export function countriesIn(title: string): { country: string; lat: number; lng: number }[] {
  const out = new Map<string, { country: string; lat: number; lng: number }>();
  for (const m of MATCHERS) {
    if (out.has(m.country) || !m.re.test(title)) continue;
    const [lng, lat] = CENTER.get(m.country)!;
    out.set(m.country, { country: m.country, lat, lng });
  }
  return [...out.values()];
}
