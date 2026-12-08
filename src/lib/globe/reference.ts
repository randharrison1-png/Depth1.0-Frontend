/**
 * Curated reference maps for layers that have no free live feed. Locations are
 * approximate (city or field level) and capacities are rounded public figures,
 * so treat them as orientation, not as trading data.
 */
import type { GlobePath, GlobePoint, LayerId } from "./types";

type Row = [name: string, lat: number, lng: number, kind: string, weight: number, facts?: [string, string][]];

function rows(layer: LayerId, list: Row[]): GlobePoint[] {
  return list.map(([name, lat, lng, kind, weight, facts], i) => ({ id: `${layer}-${i}`, layer, name, lat, lng, kind, weight, facts }));
}

// 2. Agricultural production ------------------------------------------------------
export const AGRICULTURE = rows("agriculture", [
  ["US Corn Belt", 41.6, -93.6, "Corn, soybeans", 1, [["Share", "~30% world corn, ~28% soy"], ["Planting", "Apr–May"], ["Harvest", "Sep–Nov"]]],
  ["US Southern Plains", 37.7, -98.5, "Winter wheat", 0.7, [["Crop", "Hard red winter wheat"], ["Harvest", "Jun–Jul"]]],
  ["US Northern Plains", 47.5, -100.5, "Spring wheat", 0.5, [["Crop", "Spring wheat, durum"], ["Harvest", "Aug–Sep"]]],
  ["West Texas", 33.6, -101.9, "Cotton", 0.6, [["Share", "~40% of US cotton"], ["Harvest", "Oct–Dec"]]],
  ["Canadian Prairies", 51.5, -106.5, "Wheat, canola", 0.6, [["Crop", "Spring wheat, canola"], ["Harvest", "Aug–Sep"]]],
  ["Mato Grosso", -13, -55.5, "Soybeans, corn", 1, [["Share", "~27% of Brazil soy"], ["Soy harvest", "Jan–Apr"], ["Safrinha corn", "Jun–Aug"]]],
  ["Paraná", -24.5, -51.5, "Soybeans, corn", 0.6, [["Crop", "Soy, corn, wheat"]]],
  ["Minas Gerais", -21, -45, "Coffee", 0.8, [["Share", "~half of Brazil arabica"], ["Harvest", "May–Sep"], ["Frost risk", "Jun–Aug"]]],
  ["Argentine Pampas", -34, -61.5, "Soybeans, corn, wheat", 0.8, [["Soy harvest", "Apr–Jun"], ["Wheat harvest", "Nov–Jan"]]],
  ["Ukraine black earth", 48.5, 33, "Wheat, corn, sunflower", 0.7, [["Wheat harvest", "Jul–Aug"], ["Corn harvest", "Sep–Nov"]]],
  ["Southern Russia", 46, 41, "Wheat", 0.9, [["Share", "Largest wheat exporter"], ["Harvest", "Jul–Aug"]]],
  ["France Beauce", 48.2, 1.6, "Wheat", 0.5, [["Crop", "Soft wheat, EU's largest"], ["Harvest", "Jul"]]],
  ["Punjab", 30.8, 75.5, "Wheat, rice", 0.6, [["Wheat harvest", "Apr–May"]]],
  ["Gujarat / Maharashtra", 21.5, 74, "Cotton", 0.6, [["Crop", "India cotton belt"], ["Harvest", "Oct–Jan"]]],
  ["North China Plain", 36, 116, "Wheat, corn", 0.9, [["Share", "~half of China wheat"], ["Wheat harvest", "Jun"]]],
  ["Northeast China", 45.5, 126, "Corn, soybeans", 0.7, [["Harvest", "Sep–Oct"]]],
  ["Xinjiang", 41.5, 82, "Cotton", 0.7, [["Share", "~85% of China cotton"], ["Harvest", "Sep–Nov"]]],
  ["Central Highlands, Vietnam", 12.7, 108, "Robusta coffee", 0.7, [["Share", "Largest robusta grower"], ["Harvest", "Oct–Jan"]]],
  ["Colombian coffee axis", 4.8, -75.7, "Arabica coffee", 0.5, [["Harvest", "Oct–Dec main, Apr–Jun fly"]]],
  ["Ivory Coast / Ghana", 6.5, -5.5, "Cocoa", 0.7, [["Share", "~60% of world cocoa"], ["Main crop", "Oct–Mar"]]],
  ["Western Australia wheatbelt", -31.5, 117.5, "Wheat", 0.5, [["Harvest", "Oct–Dec"]]],
  ["Malaysia / Indonesia", 2, 102, "Palm oil", 0.7, [["Share", "~85% of palm oil"]]],
  ["Thailand", 15, 101, "Rice, sugar", 0.5, [["Crop", "Rice exports, cane sugar"]]],
  ["São Paulo", -21.5, -48.5, "Sugar, orange juice", 0.7, [["Crop", "Sugarcane, oranges"], ["Crush", "Apr–Nov"]]],
]);

// 4. Oil and gas infrastructure -------------------------------------------------
export const ENERGY = rows("energy", [
  ["Ghawar", 25.4, 49.6, "Oil field", 1, [["Output", "~3.8 mb/d"], ["Operator", "Saudi Aramco"]]],
  ["Permian Basin", 31.9, -102.1, "Oil field", 1, [["Output", "~6.5 mb/d"], ["Country", "US"]]],
  ["Rumaila", 30.5, 47.4, "Oil field", 0.6, [["Output", "~1.4 mb/d"], ["Country", "Iraq"]]],
  ["Burgan", 28.9, 47.9, "Oil field", 0.5, [["Output", "~1.3 mb/d"], ["Country", "Kuwait"]]],
  ["Tengiz", 46.1, 53.4, "Oil field", 0.4, [["Output", "~0.9 mb/d"], ["Country", "Kazakhstan"]]],
  ["West Siberia (Samotlor)", 61.1, 76.8, "Oil field", 0.6, [["Country", "Russia"]]],
  ["Bakken", 47.9, -103.4, "Oil field", 0.4, [["Output", "~1.2 mb/d"], ["Country", "US"]]],
  ["Eagle Ford", 28.6, -98.5, "Oil field", 0.4, [["Output", "~1.1 mb/d"], ["Country", "US"]]],
  ["Alberta oil sands", 57, -111.5, "Oil field", 0.7, [["Output", "~3.5 mb/d"], ["Country", "Canada"]]],
  ["Santos pre-salt (Tupi)", -25.5, -43, "Oil field", 0.7, [["Output", "~2.5 mb/d basin"], ["Country", "Brazil"]]],
  ["Johan Sverdrup", 58.8, 2.6, "Oil field", 0.4, [["Output", "~0.75 mb/d"], ["Country", "Norway"]]],
  ["Guyana Stabroek", 8, -57, "Oil field", 0.4, [["Output", "~0.65 mb/d"], ["Operator", "ExxonMobil"]]],
  ["South Pars / North Field", 26.6, 52, "Gas field", 1, [["Note", "World's largest gas field"], ["Countries", "Qatar, Iran"]]],
  ["Haynesville", 32.3, -93.8, "Gas field", 0.5, [["Country", "US"]]],
  ["Marcellus", 41.2, -77.2, "Gas field", 0.7, [["Country", "US"]]],
  ["Yamal", 70.5, 69, "Gas field", 0.6, [["Country", "Russia"]]],
  ["Jamnagar", 22.35, 69.85, "Refinery", 0.9, [["Capacity", "~1.4 mb/d"], ["Operator", "Reliance"]]],
  ["Ulsan", 35.5, 129.35, "Refinery", 0.6, [["Capacity", "~0.84 mb/d"], ["Operator", "SK Energy"]]],
  ["Port Arthur", 29.9, -93.95, "Refinery", 0.5, [["Capacity", "~0.63 mb/d"], ["Operator", "Motiva"]]],
  ["Baytown", 29.75, -95.0, "Refinery", 0.5, [["Capacity", "~0.59 mb/d"], ["Operator", "ExxonMobil"]]],
  ["Ruwais", 24.1, 52.7, "Refinery", 0.6, [["Capacity", "~0.92 mb/d"], ["Operator", "ADNOC"]]],
  ["Rotterdam (Pernis)", 51.88, 4.38, "Refinery", 0.4, [["Capacity", "~0.4 mb/d"], ["Operator", "Shell"]]],
  ["Zhoushan", 30.1, 122.1, "Refinery", 0.6, [["Capacity", "~0.8 mb/d"], ["Operator", "ZPC"]]],
  ["Dangote", 6.45, 3.8, "Refinery", 0.5, [["Capacity", "~0.65 mb/d"], ["Country", "Nigeria"]]],
  ["Singapore (Jurong)", 1.27, 103.68, "Refinery", 0.5, [["Capacity", "~1.4 mb/d (several)"]]],
  ["Ras Laffan", 25.9, 51.55, "LNG export", 1, [["Capacity", "~77 mtpa"], ["Country", "Qatar"]]],
  ["Sabine Pass", 29.73, -93.87, "LNG export", 0.6, [["Capacity", "~30 mtpa"], ["Operator", "Cheniere"]]],
  ["Corpus Christi LNG", 27.88, -97.25, "LNG export", 0.4, [["Capacity", "~25 mtpa"]]],
  ["Plaquemines LNG", 29.6, -89.7, "LNG export", 0.4, [["Capacity", "~20 mtpa"]]],
  ["Gorgon / Wheatstone", -20.8, 115.4, "LNG export", 0.5, [["Country", "Australia"]]],
  ["Gladstone", -23.85, 151.25, "LNG export", 0.4, [["Country", "Australia"]]],
  ["Yamal LNG (Sabetta)", 71.27, 72.07, "LNG export", 0.4, [["Capacity", "~17 mtpa"], ["Country", "Russia"]]],
  ["Bonny LNG", 4.42, 7.15, "LNG export", 0.3, [["Country", "Nigeria"]]],
  ["Gate terminal Rotterdam", 51.97, 4.05, "LNG import", 0.3, [["Country", "Netherlands"]]],
  ["Futtsu", 35.3, 139.8, "LNG import", 0.4, [["Country", "Japan"]]],
  ["Ras Tanura", 26.64, 50.16, "Oil export terminal", 0.9, [["Country", "Saudi Arabia"]]],
  ["Basra Oil Terminal", 29.68, 48.8, "Oil export terminal", 0.6, [["Country", "Iraq"]]],
  ["Primorsk", 60.35, 28.6, "Oil export terminal", 0.5, [["Country", "Russia"]]],
  ["Novorossiysk / CPC", 44.65, 37.8, "Oil export terminal", 0.5, [["Country", "Russia, Kazakhstan"]]],
  ["Corpus Christi", 27.8, -97.4, "Oil export terminal", 0.6, [["Note", "Largest US crude export port"]]],
]);

export const ENERGY_PATHS: GlobePath[] = (
  [
    ["Druzhba pipeline", "Oil pipeline", [[54.9, 52.3], [53.2, 45], [52.4, 31], [52.1, 23.7], [52.4, 14.5]]],
    ["Keystone pipeline", "Oil pipeline", [[52.6, -111.3], [49, -104], [40.8, -97], [36, -96.8], [29.9, -95]]],
    ["Permian to Gulf Coast", "Oil pipeline", [[31.9, -102.1], [30.5, -99], [27.8, -97.4]]],
    ["East-West (Petroline)", "Oil pipeline", [[25.4, 49.6], [24.7, 44], [24.1, 38.1]]],
    ["Kirkuk–Ceyhan", "Oil pipeline", [[35.5, 44.4], [37, 42], [37.3, 38], [36.9, 35.9]]],
    ["CPC pipeline", "Oil pipeline", [[46.1, 53.4], [46.3, 48], [45.5, 41], [44.65, 37.8]]],
    ["ESPO", "Oil pipeline", [[56.8, 105.8], [55, 115], [53.5, 123], [51.5, 132], [42.8, 133]]],
    ["Habshan–Fujairah", "Oil pipeline", [[23.8, 53.7], [24.4, 55.5], [25.1, 56.3]]],
    ["TurkStream", "Gas pipeline", [[44.9, 37.3], [43.5, 32], [41.6, 28.1]]],
    ["Power of Siberia", "Gas pipeline", [[62, 116], [55, 124], [50.3, 127.5], [45, 125]]],
    ["Nord Stream (offline)", "Gas pipeline", [[60.5, 28.5], [59.5, 22], [57, 18.5], [54.6, 13.7], [54.1, 13.6]]],
    ["Langeled / Norway–UK", "Gas pipeline", [[62.8, 6.9], [60.6, 3.5], [56, 1], [53.6, 0.1]]],
    ["Trans-Adriatic / TANAP", "Gas pipeline", [[41.4, 47.5], [40, 40], [40.6, 33], [41.2, 26.3], [40.8, 22], [40.4, 19.5], [40.4, 18.3]]],
  ] as [string, string, [number, number][]][]
).map(([name, kind, coords], i) => ({ id: `energy-path-${i}`, layer: "energy" as const, name, kind, coords, alert: name.includes("offline") }));

// 5. Electricity markets ---------------------------------------------------------
export const POWER = rows("power", [
  ["ERCOT (Texas)", 30.3, -97.7, "Power market", 0.9, [["Hub", "ERCOT North/Houston"], ["Note", "Islanded grid, scarcity pricing to $5,000/MWh"]]],
  ["PJM Western Hub", 39.9, -77.5, "Power market", 1, [["Region", "13 states + DC"], ["Note", "Largest US wholesale market"]]],
  ["MISO Indiana Hub", 39.8, -86.2, "Power market", 0.8, [["Region", "Midwest"]]],
  ["CAISO SP15", 34.05, -118.25, "Power market", 0.7, [["Region", "California"]]],
  ["NYISO Zone J", 40.7, -74, "Power market", 0.5, [["Region", "New York City"]]],
  ["ISO-NE Mass Hub", 42.36, -71.06, "Power market", 0.4, [["Note", "Gas-constrained in winter"]]],
  ["Henry Hub", 30.0, -92.3, "Gas price hub", 0.9, [["Contract", "NYMEX NG"]]],
  ["German power (EEX)", 51.3, 12.4, "Power market", 0.8, [["Contract", "German baseload"]]],
  ["Nord Pool", 59.9, 10.75, "Power market", 0.6, [["Region", "Nordics, Baltics"]]],
  ["France (EPEX)", 48.86, 2.35, "Power market", 0.6, [["Note", "~65% nuclear"]]],
  ["UK (N2EX)", 51.5, -0.12, "Power market", 0.5, []],
  ["TTF (Netherlands)", 52.37, 4.9, "Gas price hub", 0.9, [["Contract", "ICE Dutch TTF"]]],
  ["JEPX Japan", 35.68, 139.76, "Power market", 0.5, [["Note", "LNG-driven pricing"]]],
  ["NEM Australia", -33.87, 151.2, "Power market", 0.4, []],
  ["China State Grid", 39.9, 116.4, "Power market", 0.7, [["Note", "Coal-dominated, regulated"]]],
  ["India (IEX)", 28.6, 77.2, "Power market", 0.5, []],
]);

// 6. Industrial activity ---------------------------------------------------------
export const INDUSTRY = rows("industry", [
  ["Tangshan", 39.63, 118.18, "Steel cluster", 1, [["Output", "~130 Mt/yr crude steel"], ["Note", "Watch curbs and output cuts"]]],
  ["Baowu (Shanghai)", 31.4, 121.45, "Steel mill", 0.8, [["Company", "China Baowu, world #1"]]],
  ["Anshan", 41.1, 122.99, "Steel mill", 0.5, [["Company", "Ansteel"]]],
  ["Gwangyang / Pohang", 34.9, 127.7, "Steel mill", 0.5, [["Company", "POSCO"]]],
  ["Kimitsu / Nippon Steel", 35.33, 139.88, "Steel mill", 0.4, [["Company", "Nippon Steel"]]],
  ["Jamshedpur", 22.8, 86.2, "Steel mill", 0.4, [["Company", "Tata Steel"]]],
  ["Vijayanagar", 15.18, 76.66, "Steel mill", 0.4, [["Company", "JSW Steel"]]],
  ["IJmuiden", 52.47, 4.6, "Steel mill", 0.3, [["Company", "Tata Steel Europe"]]],
  ["Duisburg", 51.43, 6.76, "Steel mill", 0.3, [["Company", "Thyssenkrupp"]]],
  ["Gary Works", 41.6, -87.33, "Steel mill", 0.3, [["Company", "US Steel"]]],
  ["Magnitogorsk", 53.4, 59.05, "Steel mill", 0.4, [["Company", "MMK"]]],
  ["Shandong (Weiqiao)", 37.2, 117.6, "Aluminum smelter", 0.8, [["Company", "China Hongqiao"]]],
  ["Xinjiang aluminum", 44.3, 86.05, "Aluminum smelter", 0.6, [["Note", "Coal-powered capacity"]]],
  ["Yunnan aluminum", 25, 102.7, "Aluminum smelter", 0.5, [["Note", "Hydro-powered; dry season curbs"]]],
  ["EGA Jebel Ali", 25.0, 55.07, "Aluminum smelter", 0.5, [["Company", "Emirates Global Aluminium"]]],
  ["Ma'aden Ras Al-Khair", 27.5, 49.2, "Aluminum smelter", 0.3, []],
  ["Krasnoyarsk", 56.0, 92.9, "Aluminum smelter", 0.5, [["Company", "Rusal"]]],
  ["Alma (Québec)", 48.55, -71.65, "Aluminum smelter", 0.3, [["Company", "Rio Tinto"]]],
  ["Guixi", 28.3, 117.2, "Copper smelter", 0.5, [["Company", "Jiangxi Copper"]]],
  ["Saganoseki", 33.24, 131.88, "Copper smelter", 0.3, [["Company", "JX Metals"]]],
  ["Hamburg (Aurubis)", 53.52, 10.02, "Copper smelter", 0.3, [["Company", "Aurubis"]]],
  ["Gresik", -7.15, 112.6, "Copper smelter", 0.3, [["Company", "Freeport / Smelting"]]],
  ["Shenzhen / Pearl River Delta", 22.6, 114, "Factory cluster", 0.8, [["Note", "Electronics, export manufacturing"]]],
  ["Ruhr", 51.45, 7.0, "Factory cluster", 0.5, [["Note", "Chemicals, steel, machinery"]]],
]);

// 7. Mining operations -----------------------------------------------------------
export const MINING = rows("mining", [
  ["Escondida", -24.27, -69.07, "Copper mine", 1, [["Output", "~1.1 Mt Cu/yr"], ["Operator", "BHP"]]],
  ["Collahuasi", -20.98, -68.7, "Copper mine", 0.5, [["Country", "Chile"]]],
  ["El Teniente", -34.09, -70.35, "Copper mine", 0.4, [["Operator", "Codelco"]]],
  ["Cerro Verde", -16.53, -71.6, "Copper mine", 0.4, [["Country", "Peru"]]],
  ["Las Bambas", -14.07, -72.33, "Copper mine", 0.4, [["Note", "Frequent road blockades"]]],
  ["Grasberg", -4.05, 137.11, "Copper, gold mine", 0.8, [["Operator", "Freeport-McMoRan"]]],
  ["Kamoa-Kakula", -10.77, 25.85, "Copper mine", 0.6, [["Country", "DR Congo"]]],
  ["Oyu Tolgoi", 43.0, 106.85, "Copper mine", 0.4, [["Country", "Mongolia"]]],
  ["Morenci", 33.08, -109.36, "Copper mine", 0.4, [["Country", "US"]]],
  ["Cobre Panamá (halted)", 8.83, -80.6, "Copper mine", 0.3, [["Status", "Halted since 2023"]]],
  ["Muruntau", 41.5, 64.57, "Gold mine", 0.7, [["Country", "Uzbekistan"]]],
  ["Nevada Gold Mines", 40.75, -116.6, "Gold mine", 0.8, [["Operator", "Barrick / Newmont"]]],
  ["Olimpiada", 59.6, 92.0, "Gold mine", 0.5, [["Operator", "Polyus"]]],
  ["Lihir", -3.12, 152.64, "Gold mine", 0.4, [["Country", "Papua New Guinea"]]],
  ["Witwatersrand", -26.2, 27.8, "Gold mines", 0.5, [["Country", "South Africa"]]],
  ["Boddington", -32.75, 116.37, "Gold mine", 0.4, [["Country", "Australia"]]],
  ["Peñasquito", 24.65, -101.7, "Silver, gold mine", 0.6, [["Country", "Mexico"]]],
  ["Fresnillo", 23.17, -102.87, "Silver mine", 0.5, [["Country", "Mexico"]]],
  ["Cannington", -21.86, 140.9, "Silver mine", 0.3, [["Country", "Australia"]]],
  ["Pilbara iron ore", -22.6, 117.8, "Iron ore mines", 1, [["Operators", "Rio Tinto, BHP, Fortescue"]]],
  ["Carajás", -6.07, -50.15, "Iron ore mine", 0.7, [["Operator", "Vale"]]],
  ["Simandou", 8.6, -8.9, "Iron ore mine", 0.5, [["Note", "New supply from 2025"]]],
  ["Norilsk", 69.35, 88.2, "Nickel, palladium", 0.6, [["Operator", "Nornickel"]]],
  ["Greenbushes", -33.86, 116.06, "Lithium mine", 0.4, [["Country", "Australia"]]],
]);

// 8. Commodity inventories -------------------------------------------------------
export const INVENTORIES = rows("inventories", [
  ["Cushing, Oklahoma", 35.98, -96.77, "Crude storage hub", 1, [["Contract", "NYMEX WTI delivery"], ["Report", "EIA weekly, Wed 10:30 ET"]]],
  ["US Gulf Coast storage", 29.7, -94.9, "Crude storage", 0.7, [["Report", "EIA PADD 3"]]],
  ["US Strategic Petroleum Reserve", 29.4, -94.1, "Government reserve", 0.6, [["Report", "DOE weekly"]]],
  ["ARA (Amsterdam–Rotterdam–Antwerp)", 51.6, 4.2, "Oil product storage", 0.8, [["Report", "Insights Global weekly"]]],
  ["Fujairah", 25.15, 56.35, "Oil product storage", 0.6, [["Report", "FEDCom/S&P weekly"]]],
  ["Singapore", 1.26, 103.75, "Oil product storage", 0.6, [["Report", "Enterprise Singapore weekly"]]],
  ["Shandong teapots / Qingdao", 36.07, 120.38, "Crude storage", 0.5, []],
  ["US gas storage (East region)", 40.5, -80, "Gas storage", 0.7, [["Report", "EIA weekly, Thu 10:30 ET"]]],
  ["US gas storage (South Central)", 31.5, -92.5, "Gas storage", 0.7, [["Report", "EIA weekly"]]],
  ["Rehden (Germany)", 52.6, 8.48, "Gas storage", 0.5, [["Report", "GIE AGSI daily"]]],
  ["LME warehouses Rotterdam", 51.9, 4.45, "Metals warehouse", 0.5, [["Report", "LME daily stocks"]]],
  ["LME warehouses Port Klang", 3.0, 101.39, "Metals warehouse", 0.5, [["Report", "LME daily stocks"]]],
  ["LME warehouses New Orleans", 29.95, -90.07, "Metals warehouse", 0.4, [["Report", "LME daily stocks"]]],
  ["COMEX vaults New York", 40.7, -74.01, "Precious metals vault", 0.6, [["Report", "CME daily"]]],
  ["London bullion vaults", 51.51, -0.09, "Precious metals vault", 0.6, [["Report", "LBMA monthly"]]],
  ["SHFE warehouses Shanghai", 31.23, 121.47, "Metals warehouse", 0.5, [["Report", "SHFE weekly, Fri"]]],
  ["US grain elevators (Illinois)", 40.6, -89.4, "Grain storage", 0.5, [["Report", "USDA Grain Stocks quarterly"]]],
]);

// 9. Geopolitical hotspots (headlines are live) ---------------------------------
export const GEO_HOTSPOTS = rows("geopolitics", [
  ["Ukraine–Russia", 48.5, 37.5, "Armed conflict", 1, [["Watch", "Black Sea grain, refinery strikes"]]],
  ["Red Sea / Houthis", 15.3, 42.5, "Shipping attacks", 0.9, [["Watch", "Suez diversions, tanker rates"]]],
  ["Israel–Gaza–Lebanon", 31.5, 34.8, "Armed conflict", 0.8, [["Watch", "Regional escalation, oil risk premium"]]],
  ["Iran", 32.4, 53.7, "Sanctions", 0.9, [["Watch", "Hormuz, export enforcement"]]],
  ["Venezuela", 7.5, -66, "Sanctions", 0.6, [["Watch", "Oil licenses"]]],
  ["Russia sanctions / price cap", 55.75, 37.6, "Sanctions", 0.8, [["Watch", "Shadow fleet, price cap"]]],
  ["Taiwan Strait", 24.5, 119.5, "Military tension", 0.7, [["Watch", "Semiconductors, shipping"]]],
  ["South China Sea", 12, 114, "Territorial dispute", 0.5, []],
  ["Sudan", 15.5, 32.5, "Armed conflict", 0.5, [["Watch", "Gold, Port Sudan"]]],
  ["Sahel (Mali, Niger, Burkina Faso)", 15, 2, "Armed conflict", 0.5, [["Watch", "Gold, uranium"]]],
  ["DR Congo east", -1.7, 29.2, "Armed conflict", 0.5, [["Watch", "Cobalt, tin, copper"]]],
  ["Libya", 27, 17, "Political crisis", 0.5, [["Watch", "Oil field shut-ins"]]],
  ["US–China trade", 38.9, -77.04, "Trade restrictions", 0.8, [["Watch", "Tariffs, export controls"]]],
]);

/** Which hotspot a headline from a given source country most likely concerns. */
export const GEO_QUERY =
  '(sanctions OR missile OR airstrike OR "military" OR blockade OR tariff OR "export ban") (oil OR gas OR grain OR wheat OR gold OR shipping OR tanker)';
export const LABOR_QUERY = '(strike OR walkout OR "work stoppage" OR shutdown OR blockade) (mine OR port OR refinery OR dockworkers OR smelter OR railway)';

/** Places that labor headlines are matched to by name. */
export const LABOR_PLACES = rows("labor", [
  ["Chile mines", -23.6, -70.4, "Mining", 0.6],
  ["Peru mines", -12.0, -77.0, "Mining", 0.5],
  ["Escondida", -24.27, -69.07, "Mining", 0.4],
  ["Las Bambas", -14.07, -72.33, "Mining", 0.4],
  ["Grasberg", -4.05, 137.11, "Mining", 0.4],
  ["South Africa mines", -26.2, 28.0, "Mining", 0.5],
  ["Australia ports and mines", -20.3, 118.6, "Mining, ports", 0.4],
  ["US East and Gulf Coast ports", 40.67, -74.05, "Ports", 0.6],
  ["US West Coast ports", 33.74, -118.27, "Ports", 0.5],
  ["Canada rail and ports", 49.29, -123.1, "Rail, ports", 0.5],
  ["Rotterdam / Antwerp port", 51.9, 4.3, "Ports", 0.5],
  ["Hamburg port", 53.54, 9.98, "Ports", 0.3],
  ["France refineries and ports", 49.48, 0.1, "Refineries, ports", 0.5],
  ["UK ports", 51.95, 1.33, "Ports", 0.3],
  ["Nigeria oil", 4.8, 7.0, "Oil", 0.4],
  ["Norway oil and gas", 58.97, 5.73, "Oil and gas", 0.4],
  ["Argentina grain ports", -32.95, -60.65, "Grain ports", 0.5],
  ["Brazil ports", -23.96, -46.33, "Ports", 0.4],
  ["India ports", 18.95, 72.95, "Ports", 0.3],
  ["South Korea industry", 35.5, 129.35, "Industry", 0.3],
  ["Germany rail", 50.1, 8.68, "Rail", 0.3],
]);
/** Words in a headline that map to a LABOR_PLACES entry. */
export const LABOR_KEYWORDS: [RegExp, number][] = [
  [/escondida/i, 2],
  [/bambas/i, 3],
  [/grasberg|freeport indonesia/i, 4],
  [/chile|codelco|antofagasta/i, 0],
  [/peru/i, 1],
  [/south africa|sibanye|implats|amplats/i, 5],
  [/australia|pilbara|newcastle/i, 6],
  [/\bila\b|longshoremen|east coast port|gulf coast port|new york|houston port/i, 7],
  [/\bilwu\b|west coast port|los angeles|long beach|oakland/i, 8],
  [/canada|canadian|\bcn\b|\bcpkc\b|vancouver|montreal/i, 9],
  [/rotterdam|antwerp|belgi|netherlands|dutch/i, 10],
  [/hamburg|bremerhaven/i, 11],
  [/france|french|totalenergies|le havre|marseille/i, 12],
  [/\buk\b|britain|british|felixstowe|liverpool/i, 13],
  [/nigeria/i, 14],
  [/norway|norwegian|equinor/i, 15],
  [/argentin|rosario/i, 16],
  [/brazil|santos/i, 17],
  [/india/i, 18],
  [/korea|hyundai|samsung/i, 19],
  [/germany|german|deutsche bahn|\bgdl\b/i, 20],
];

// 11. Rail and trucking ----------------------------------------------------------
export const FREIGHT_PATHS: GlobePath[] = (
  [
    ["BNSF Transcon (LA–Chicago)", "Rail corridor", [[34.05, -118.25], [34.9, -117], [35.2, -111.65], [35.1, -106.6], [35.2, -101.8], [37.7, -97.3], [39.1, -94.6], [41.88, -87.63]]],
    ["UP Overland (Oakland–Chicago)", "Rail corridor", [[37.8, -122.27], [39.5, -119.8], [40.76, -111.9], [41.14, -104.8], [41.26, -95.93], [41.88, -87.63]]],
    ["Northern grain route (PNW–Midwest)", "Rail corridor", [[47.6, -122.3], [47.66, -117.4], [46.87, -96.79], [44.98, -93.27], [41.88, -87.63]]],
    ["Chicago–New York", "Rail corridor", [[41.88, -87.63], [41.5, -81.7], [42.65, -73.75], [40.71, -74.0]]],
    ["Houston–Chicago", "Rail corridor", [[29.76, -95.37], [32.78, -96.8], [35.47, -97.52], [39.1, -94.6], [41.88, -87.63]]],
    ["CN mainline (Vancouver–Toronto)", "Rail corridor", [[49.28, -123.1], [53.55, -113.5], [52.13, -106.67], [49.9, -97.14], [48.38, -89.25], [43.65, -79.38]]],
    ["Trans-Siberian", "Rail corridor", [[55.75, 37.6], [56.84, 60.6], [55.03, 82.9], [52.3, 104.3], [48.48, 135.07], [43.12, 131.9]]],
    ["China–Europe Railway Express", "Rail corridor", [[34.26, 108.94], [43.8, 87.6], [43.24, 76.9], [51.17, 71.43], [55.75, 37.6], [52.23, 21.0], [51.23, 6.78]]],
    ["Beijing–Guangzhou freight", "Rail corridor", [[39.9, 116.4], [34.75, 113.62], [30.59, 114.3], [28.23, 112.94], [23.13, 113.26]]],
    ["Daqin coal line", "Rail corridor", [[40.08, 113.3], [39.63, 118.18], [39.93, 119.6]]],
    ["Pilbara iron ore railways", "Rail corridor", [[-22.6, 117.8], [-20.3, 118.6]]],
    ["Carajás railway", "Rail corridor", [[-6.07, -50.15], [-4.5, -47.5], [-2.55, -44.3]]],
    ["Rhine–Alpine corridor", "Rail corridor", [[51.9, 4.47], [51.23, 6.78], [50.11, 8.68], [47.56, 7.59], [45.46, 9.19], [44.41, 8.93]]],
    ["Mumbai–Delhi freight corridor", "Rail corridor", [[18.95, 72.95], [21.17, 72.83], [23.02, 72.57], [26.91, 75.79], [28.61, 77.21]]],
    ["I-35 NAFTA trucking corridor", "Truck corridor", [[27.5, -99.5], [29.42, -98.49], [32.78, -96.8], [35.47, -97.52], [39.1, -94.6], [44.98, -93.27]]],
    ["I-5 West Coast trucking", "Truck corridor", [[32.72, -117.16], [34.05, -118.25], [37.8, -122.27], [45.52, -122.68], [47.6, -122.3]]],
  ] as [string, string, [number, number][]][]
).map(([name, kind, coords], i) => ({ id: `freight-${i}`, layer: "freight" as const, name, kind, coords }));

export const FREIGHT_POINTS = rows("freight", [
  ["Chicago rail hub", 41.88, -87.63, "Rail interchange", 1, [["Note", "All six Class I railroads meet"]]],
  ["Kansas City", 39.1, -94.6, "Rail interchange", 0.5],
  ["Laredo border crossing", 27.5, -99.5, "Truck/rail border", 0.7, [["Note", "Busiest US–Mexico freight crossing"]]],
  ["Duisburg inland port", 51.43, 6.76, "Inland terminal", 0.6],
  ["Khorgos dry port", 44.2, 80.4, "Inland terminal", 0.5, [["Note", "China–Kazakhstan gateway"]]],
  ["Malaszewicze", 52.03, 23.53, "Rail border", 0.4, [["Note", "EU–Belarus gauge change"]]],
]);

// 15. Market activity -------------------------------------------------------------
export type Exchange = {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  tz: string;
  /** Local open and close, "HH:MM". Sessions crossing midnight have open > close. */
  open: string;
  close: string;
  /** Days the session starts on: 0 = Sunday. */
  days: number[];
  products: string;
  weight: number;
};

export const EXCHANGES: Exchange[] = [
  { id: "cme", name: "CME Globex", city: "Chicago", lat: 41.88, lng: -87.63, tz: "America/Chicago", open: "17:00", close: "16:00", days: [0, 1, 2, 3, 4], products: "ES, NQ, CL, NG, ZC, ZS, ZW, GC, SI, HG", weight: 1 },
  { id: "nyse", name: "NYSE / Nasdaq", city: "New York", lat: 40.71, lng: -74.01, tz: "America/New_York", open: "09:30", close: "16:00", days: [1, 2, 3, 4, 5], products: "US equities", weight: 1 },
  { id: "ice-eu", name: "ICE Futures Europe", city: "London", lat: 51.51, lng: -0.09, tz: "Europe/London", open: "01:00", close: "23:00", days: [1, 2, 3, 4, 5], products: "Brent, gasoil, TTF", weight: 0.9 },
  { id: "lse", name: "London Stock Exchange", city: "London", lat: 51.515, lng: -0.1, tz: "Europe/London", open: "08:00", close: "16:30", days: [1, 2, 3, 4, 5], products: "UK equities", weight: 0.7 },
  { id: "lme", name: "London Metal Exchange", city: "London", lat: 51.52, lng: -0.08, tz: "Europe/London", open: "01:00", close: "19:00", days: [1, 2, 3, 4, 5], products: "Copper, aluminum, nickel, zinc", weight: 0.8 },
  { id: "eurex", name: "Eurex / Xetra", city: "Frankfurt", lat: 50.11, lng: 8.68, tz: "Europe/Berlin", open: "08:00", close: "22:00", days: [1, 2, 3, 4, 5], products: "Bund, DAX, Euro Stoxx", weight: 0.8 },
  { id: "eex", name: "EEX", city: "Leipzig", lat: 51.34, lng: 12.37, tz: "Europe/Berlin", open: "08:00", close: "18:00", days: [1, 2, 3, 4, 5], products: "European power, carbon", weight: 0.5 },
  { id: "tse", name: "Tokyo Stock Exchange", city: "Tokyo", lat: 35.68, lng: 139.78, tz: "Asia/Tokyo", open: "09:00", close: "15:30", days: [1, 2, 3, 4, 5], products: "Japan equities", weight: 0.8 },
  { id: "ose", name: "Osaka Exchange", city: "Osaka", lat: 34.69, lng: 135.5, tz: "Asia/Tokyo", open: "08:45", close: "06:00", days: [1, 2, 3, 4, 5], products: "Nikkei 225 futures", weight: 0.6 },
  { id: "shfe", name: "Shanghai Futures Exchange", city: "Shanghai", lat: 31.23, lng: 121.5, tz: "Asia/Shanghai", open: "09:00", close: "15:00", days: [1, 2, 3, 4, 5], products: "Copper, rebar, crude (INE)", weight: 0.8 },
  { id: "dce", name: "Dalian Commodity Exchange", city: "Dalian", lat: 38.91, lng: 121.6, tz: "Asia/Shanghai", open: "09:00", close: "15:00", days: [1, 2, 3, 4, 5], products: "Iron ore, soybeans", weight: 0.6 },
  { id: "hkex", name: "HKEX", city: "Hong Kong", lat: 22.28, lng: 114.16, tz: "Asia/Hong_Kong", open: "09:30", close: "16:00", days: [1, 2, 3, 4, 5], products: "HK equities, Hang Seng", weight: 0.7 },
  { id: "sgx", name: "SGX", city: "Singapore", lat: 1.28, lng: 103.85, tz: "Asia/Singapore", open: "07:25", close: "05:15", days: [1, 2, 3, 4, 5], products: "Iron ore, rubber, FX", weight: 0.6 },
  { id: "nse", name: "NSE India", city: "Mumbai", lat: 19.06, lng: 72.86, tz: "Asia/Kolkata", open: "09:15", close: "15:30", days: [1, 2, 3, 4, 5], products: "Nifty, Indian equities", weight: 0.6 },
  { id: "asx", name: "ASX", city: "Sydney", lat: -33.87, lng: 151.21, tz: "Australia/Sydney", open: "10:00", close: "16:00", days: [1, 2, 3, 4, 5], products: "Australian equities", weight: 0.5 },
  { id: "b3", name: "B3", city: "São Paulo", lat: -23.55, lng: -46.63, tz: "America/Sao_Paulo", open: "10:00", close: "17:00", days: [1, 2, 3, 4, 5], products: "Ibovespa, coffee, cattle", weight: 0.5 },
  { id: "dme", name: "Dubai Mercantile Exchange", city: "Dubai", lat: 25.2, lng: 55.27, tz: "Asia/Dubai", open: "02:00", close: "01:00", days: [1, 2, 3, 4, 5], products: "Oman crude", weight: 0.4 },
];

/** Is an exchange's session open at the given instant? Ignores holidays. */
export function exchangeOpen(ex: Exchange, at = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: ex.tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const o = toMin(ex.open);
  const c = toMin(ex.close);
  if (o < c) return ex.days.includes(day) && mins >= o && mins < c;
  // Overnight session: open today after `o`, or still open from yesterday's start before `c`.
  return (ex.days.includes(day) && mins >= o) || (ex.days.includes((day + 6) % 7) && mins < c);
}

/** Weather sample sites: crop regions, gas demand centers and power hubs. */
export const WEATHER_SITES: { name: string; lat: number; lng: number; why: string }[] = [
  { name: "Des Moines", lat: 41.6, lng: -93.6, why: "Corn, soybeans" },
  { name: "Wichita", lat: 37.7, lng: -97.3, why: "Winter wheat" },
  { name: "Fargo", lat: 46.9, lng: -96.8, why: "Spring wheat" },
  { name: "Lubbock", lat: 33.6, lng: -101.9, why: "Cotton" },
  { name: "Chicago", lat: 41.88, lng: -87.63, why: "Gas demand" },
  { name: "New York", lat: 40.71, lng: -74.01, why: "Gas and power demand" },
  { name: "Boston", lat: 42.36, lng: -71.06, why: "Gas and power demand" },
  { name: "Houston", lat: 29.76, lng: -95.37, why: "ERCOT, Gulf energy" },
  { name: "Dallas", lat: 32.78, lng: -96.8, why: "ERCOT demand" },
  { name: "Atlanta", lat: 33.75, lng: -84.39, why: "Gas and power demand" },
  { name: "Los Angeles", lat: 34.05, lng: -118.25, why: "CAISO demand" },
  { name: "Saskatoon", lat: 52.13, lng: -106.67, why: "Wheat, canola" },
  { name: "Sorriso", lat: -12.55, lng: -55.7, why: "Soybeans" },
  { name: "Varginha", lat: -21.55, lng: -45.43, why: "Arabica coffee" },
  { name: "Rosario", lat: -32.95, lng: -60.65, why: "Soy, corn" },
  { name: "Buon Ma Thuot", lat: 12.67, lng: 108.04, why: "Robusta coffee" },
  { name: "Krasnodar", lat: 45.04, lng: 38.98, why: "Wheat" },
  { name: "Kharkiv", lat: 49.99, lng: 36.23, why: "Wheat, corn" },
  { name: "Paris", lat: 48.86, lng: 2.35, why: "Wheat, power demand" },
  { name: "Berlin", lat: 52.52, lng: 13.4, why: "Gas and power demand" },
  { name: "London", lat: 51.51, lng: -0.13, why: "Gas demand" },
  { name: "Zhengzhou", lat: 34.75, lng: 113.62, why: "Wheat" },
  { name: "Harbin", lat: 45.8, lng: 126.53, why: "Corn, soybeans" },
  { name: "Tokyo", lat: 35.68, lng: 139.76, why: "LNG demand" },
  { name: "Seoul", lat: 37.57, lng: 126.98, why: "LNG demand" },
  { name: "Ludhiana", lat: 30.9, lng: 75.85, why: "Wheat" },
  { name: "Abidjan", lat: 5.36, lng: -4.0, why: "Cocoa" },
  { name: "Perth", lat: -31.95, lng: 115.86, why: "Wheat" },
  { name: "Kuala Lumpur", lat: 3.14, lng: 101.69, why: "Palm oil" },
  { name: "Sydney", lat: -33.87, lng: 151.2, why: "NEM power" },
];

/** Major economies for the economic indicators layer: World Bank ISO3 code and capital. */
export const ECONOMIES: { iso3: string; name: string; lat: number; lng: number; weight: number }[] = [
  { iso3: "USA", name: "United States", lat: 38.9, lng: -77.04, weight: 1 },
  { iso3: "CHN", name: "China", lat: 39.9, lng: 116.4, weight: 0.95 },
  { iso3: "DEU", name: "Germany", lat: 52.52, lng: 13.4, weight: 0.6 },
  { iso3: "JPN", name: "Japan", lat: 35.68, lng: 139.76, weight: 0.6 },
  { iso3: "IND", name: "India", lat: 28.61, lng: 77.21, weight: 0.6 },
  { iso3: "GBR", name: "United Kingdom", lat: 51.51, lng: -0.13, weight: 0.5 },
  { iso3: "FRA", name: "France", lat: 48.86, lng: 2.35, weight: 0.5 },
  { iso3: "ITA", name: "Italy", lat: 41.9, lng: 12.5, weight: 0.4 },
  { iso3: "CAN", name: "Canada", lat: 45.42, lng: -75.7, weight: 0.4 },
  { iso3: "BRA", name: "Brazil", lat: -15.79, lng: -47.88, weight: 0.4 },
  { iso3: "RUS", name: "Russia", lat: 55.75, lng: 37.62, weight: 0.4 },
  { iso3: "KOR", name: "South Korea", lat: 37.57, lng: 126.98, weight: 0.35 },
  { iso3: "AUS", name: "Australia", lat: -35.28, lng: 149.13, weight: 0.35 },
  { iso3: "MEX", name: "Mexico", lat: 19.43, lng: -99.13, weight: 0.35 },
  { iso3: "ESP", name: "Spain", lat: 40.42, lng: -3.7, weight: 0.3 },
  { iso3: "IDN", name: "Indonesia", lat: -6.2, lng: 106.85, weight: 0.3 },
  { iso3: "SAU", name: "Saudi Arabia", lat: 24.71, lng: 46.68, weight: 0.3 },
  { iso3: "TUR", name: "Turkey", lat: 39.93, lng: 32.85, weight: 0.3 },
  { iso3: "CHE", name: "Switzerland", lat: 46.95, lng: 7.45, weight: 0.25 },
  { iso3: "ARG", name: "Argentina", lat: -34.6, lng: -58.38, weight: 0.25 },
  { iso3: "ZAF", name: "South Africa", lat: -25.75, lng: 28.19, weight: 0.25 },
  { iso3: "NLD", name: "Netherlands", lat: 52.37, lng: 4.9, weight: 0.25 },
  { iso3: "POL", name: "Poland", lat: 52.23, lng: 21.01, weight: 0.2 },
  { iso3: "NGA", name: "Nigeria", lat: 9.08, lng: 7.4, weight: 0.2 },
  { iso3: "CHL", name: "Chile", lat: -33.45, lng: -70.67, weight: 0.2 },
];

/** Static points per reference layer. */
export const REFERENCE_POINTS: Partial<Record<LayerId, GlobePoint[]>> = {
  agriculture: AGRICULTURE,
  energy: ENERGY,
  power: POWER,
  industry: INDUSTRY,
  mining: MINING,
  inventories: INVENTORIES,
  freight: FREIGHT_POINTS,
};
export const REFERENCE_PATHS: Partial<Record<LayerId, GlobePath[]>> = {
  energy: ENERGY_PATHS,
  freight: FREIGHT_PATHS,
};
