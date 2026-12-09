/**
 * Fixed inputs for the live layers: where to sample live weather, which economies to
 * show, and the news queries. No reference or sample data lives here.
 */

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

export const GEO_QUERY =
  '(sanctions OR missile OR airstrike OR "military" OR blockade OR tariff OR "export ban") (oil OR gas OR grain OR wheat OR gold OR shipping OR tanker)';
export const LABOR_QUERY = '(strike OR walkout OR "work stoppage" OR shutdown OR blockade) (mine OR port OR refinery OR dockworkers OR smelter OR railway)';
