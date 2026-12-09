/**
 * Sample US stock universe for the heat map and watchlists.
 * Market caps (billions USD) and prices are rough placeholders, not live data.
 * The real list comes from Alpaca snapshots of S&P 500 constituents.
 */
export type UniverseRow = [symbol: string, name: string, sector: string, capB: number, price: number];

export const SECTORS = [
  "Technology",
  "Communication",
  "Consumer Disc.",
  "Financials",
  "Health Care",
  "Industrials",
  "Consumer Staples",
  "Energy",
  "Utilities",
  "Real Estate",
  "Materials",
] as const;

export const UNIVERSE: UniverseRow[] = [
  ["NVDA", "NVIDIA", "Technology", 4400, 180],
  ["AAPL", "Apple", "Technology", 3900, 260],
  ["MSFT", "Microsoft", "Technology", 3700, 495],
  ["AVGO", "Broadcom", "Technology", 1600, 340],
  ["ORCL", "Oracle", "Technology", 650, 230],
  ["CRM", "Salesforce", "Technology", 240, 250],
  ["AMD", "AMD", "Technology", 350, 215],
  ["CSCO", "Cisco", "Technology", 280, 70],
  ["IBM", "IBM", "Technology", 280, 300],
  ["ADBE", "Adobe", "Technology", 150, 350],
  ["QCOM", "Qualcomm", "Technology", 180, 165],
  ["TXN", "Texas Instruments", "Technology", 160, 175],
  ["MU", "Micron", "Technology", 220, 200],
  ["INTC", "Intel", "Technology", 170, 38],
  ["GOOGL", "Alphabet", "Communication", 3400, 280],
  ["META", "Meta Platforms", "Communication", 1650, 650],
  ["NFLX", "Netflix", "Communication", 460, 108],
  ["TMUS", "T-Mobile US", "Communication", 260, 230],
  ["DIS", "Disney", "Communication", 200, 112],
  ["VZ", "Verizon", "Communication", 170, 40],
  ["T", "AT&T", "Communication", 190, 26],
  ["AMZN", "Amazon", "Consumer Disc.", 2400, 225],
  ["TSLA", "Tesla", "Consumer Disc.", 1400, 430],
  ["HD", "Home Depot", "Consumer Disc.", 380, 380],
  ["MCD", "McDonald's", "Consumer Disc.", 215, 300],
  ["BKNG", "Booking", "Consumer Disc.", 170, 5200],
  ["LOW", "Lowe's", "Consumer Disc.", 140, 245],
  ["NKE", "Nike", "Consumer Disc.", 95, 64],
  ["SBUX", "Starbucks", "Consumer Disc.", 95, 84],
  ["BRK.B", "Berkshire Hathaway", "Financials", 1050, 490],
  ["JPM", "JPMorgan Chase", "Financials", 850, 310],
  ["V", "Visa", "Financials", 650, 340],
  ["MA", "Mastercard", "Financials", 520, 570],
  ["BAC", "Bank of America", "Financials", 380, 52],
  ["WFC", "Wells Fargo", "Financials", 270, 85],
  ["GS", "Goldman Sachs", "Financials", 240, 790],
  ["MS", "Morgan Stanley", "Financials", 250, 155],
  ["AXP", "American Express", "Financials", 240, 350],
  ["BLK", "BlackRock", "Financials", 170, 1100],
  ["LLY", "Eli Lilly", "Health Care", 900, 1000],
  ["UNH", "UnitedHealth", "Health Care", 300, 330],
  ["JNJ", "Johnson & Johnson", "Health Care", 480, 200],
  ["ABBV", "AbbVie", "Health Care", 400, 225],
  ["MRK", "Merck", "Health Care", 240, 95],
  ["TMO", "Thermo Fisher", "Health Care", 210, 560],
  ["ABT", "Abbott", "Health Care", 225, 130],
  ["ISRG", "Intuitive Surgical", "Health Care", 190, 540],
  ["PFE", "Pfizer", "Health Care", 145, 25],
  ["GE", "GE Aerospace", "Industrials", 320, 300],
  ["CAT", "Caterpillar", "Industrials", 270, 570],
  ["RTX", "RTX", "Industrials", 230, 175],
  ["UBER", "Uber", "Industrials", 190, 92],
  ["HON", "Honeywell", "Industrials", 130, 205],
  ["UNP", "Union Pacific", "Industrials", 135, 225],
  ["BA", "Boeing", "Industrials", 160, 210],
  ["DE", "Deere", "Industrials", 125, 470],
  ["WMT", "Walmart", "Consumer Staples", 850, 105],
  ["COST", "Costco", "Consumer Staples", 400, 900],
  ["PG", "Procter & Gamble", "Consumer Staples", 350, 150],
  ["KO", "Coca-Cola", "Consumer Staples", 300, 70],
  ["PEP", "PepsiCo", "Consumer Staples", 200, 147],
  ["PM", "Philip Morris", "Consumer Staples", 240, 155],
  ["XOM", "Exxon Mobil", "Energy", 480, 115],
  ["CVX", "Chevron", "Energy", 300, 152],
  ["COP", "ConocoPhillips", "Energy", 115, 90],
  ["EOG", "EOG Resources", "Energy", 60, 110],
  ["SLB", "Schlumberger", "Energy", 50, 35],
  ["NEE", "NextEra Energy", "Utilities", 170, 82],
  ["SO", "Southern Co", "Utilities", 100, 92],
  ["DUK", "Duke Energy", "Utilities", 95, 122],
  ["PLD", "Prologis", "Real Estate", 115, 124],
  ["AMT", "American Tower", "Real Estate", 85, 182],
  ["EQIX", "Equinix", "Real Estate", 75, 770],
  ["LIN", "Linde", "Materials", 210, 440],
  ["SHW", "Sherwin-Williams", "Materials", 85, 340],
  ["FCX", "Freeport-McMoRan", "Materials", 65, 45],
];

/** US indices (Yahoo symbols). Prices are only used if the live feed is down. */
export const INDEX_ETFS: { symbol: string; name: string; index: string; price: number }[] = [
  { symbol: "^GSPC", name: "S&P 500", index: "S&P 500", price: 6800 },
  { symbol: "^IXIC", name: "Nasdaq Composite", index: "Nasdaq", price: 23000 },
  { symbol: "^RUT", name: "Russell 2000", index: "Russell 2000", price: 2450 },
  { symbol: "^DJI", name: "Dow Jones Industrial Average", index: "Dow Jones", price: 47500 },
];

export const WORLD_INDICES: { symbol: string; name: string; price: number }[] = [
  { symbol: "^FTSE", name: "FTSE 100", price: 9700 },
  { symbol: "^N225", name: "Nikkei 225", price: 50000 },
];

export const OTHER_ETFS: { symbol: string; name: string; price: number }[] = [
  { symbol: "USO", name: "United States Oil Fund", price: 72 },
  { symbol: "BNO", name: "United States Brent Oil Fund", price: 30 },
  { symbol: "UNG", name: "United States Natural Gas Fund", price: 15 },
  { symbol: "GLD", name: "SPDR Gold Shares", price: 380 },
  { symbol: "TLT", name: "iShares 20+ Year Treasury", price: 90 },
];

/** Rates, volatility, commodities and FX. All from Yahoo Finance, no key. */
export const MACRO: { symbol: string; name: string; group: "Rates" | "Volatility" | "Commodities" | "FX"; price: number }[] = [
  { symbol: "^IRX", name: "US 13-week T-bill yield", group: "Rates", price: 3.6 },
  { symbol: "^FVX", name: "US 5-year yield", group: "Rates", price: 3.7 },
  { symbol: "^TNX", name: "US 10-year yield", group: "Rates", price: 4.1 },
  { symbol: "^TYX", name: "US 30-year yield", group: "Rates", price: 4.7 },
  { symbol: "^VIX", name: "CBOE Volatility Index", group: "Volatility", price: 16 },
  { symbol: "CL=F", name: "WTI crude oil", group: "Commodities", price: 60 },
  { symbol: "BZ=F", name: "Brent crude oil", group: "Commodities", price: 64 },
  { symbol: "NG=F", name: "Natural gas", group: "Commodities", price: 4.5 },
  { symbol: "GC=F", name: "Gold", group: "Commodities", price: 4200 },
  { symbol: "HG=F", name: "Copper", group: "Commodities", price: 5.2 },
  { symbol: "DX-Y.NYB", name: "US dollar index", group: "FX", price: 99 },
  { symbol: "EURUSD=X", name: "Euro / US dollar", group: "FX", price: 1.16 },
  { symbol: "GBPUSD=X", name: "British pound / US dollar", group: "FX", price: 1.33 },
  { symbol: "JPY=X", name: "US dollar / Japanese yen", group: "FX", price: 155 },
];

export const DEFAULT_WATCHLIST = ["NVDA", "AAPL", "MSFT", "AMZN", "GOOGL", "META", "TSLA", "JPM", "XOM", "LLY", "AVGO", "AMD"];
