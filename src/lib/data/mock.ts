/**
 * SAMPLE DATA. Deterministic placeholders shaped like the real backend responses.
 * Nothing here is live market data or real strategy or investor results.
 */
import { gauss, hashString, rng, walk } from "./random";
import { LANES, SIZE_CLASSES } from "../shipping/routes";
import { DEFAULT_WATCHLIST, INDEX_ETFS, MACRO, OTHER_ETFS, UNIVERSE, WORLD_INDICES } from "./universe";
import type {
  AlertEvent,
  AlertRule,
  Candle,
  EquityPoint,
  FundSnapshot,
  HeatmapStock,
  Investor,
  LogEntry,
  Position,
  Quote,
  Strategy,
  StrategyDetail,
  Trade,
  Vessel,
  VesselType,
  WorldMarket,
} from "./types";

/** Fixed reference date for sample data so renders are stable. */
export const AS_OF = "2026-12-08";

function businessDays(end: string, count: number): string[] {
  const out: string[] = [];
  const d = new Date(`${end}T00:00:00Z`);
  while (out.length < count) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return out.reverse();
}

const priceOf = new Map<string, { name: string; price: number }>([
  ...UNIVERSE.map(([s, n, , , p]) => [s, { name: n, price: p }] as const),
  ...INDEX_ETFS.map((e) => [e.symbol, { name: e.name, price: e.price }] as const),
  ...OTHER_ETFS.map((e) => [e.symbol, { name: e.name, price: e.price }] as const),
  ...WORLD_INDICES.map((e) => [e.symbol, { name: e.name, price: e.price }] as const),
  ...MACRO.map((e) => [e.symbol, { name: e.name, price: e.price }] as const),
]);

export function knownSymbols() {
  return [...priceOf.keys()];
}

export function mockQuote(symbol: string): Quote {
  const info = priceOf.get(symbol) ?? { name: symbol, price: 50 + (hashString(symbol) % 200) };
  const seed = hashString(symbol);
  const r = rng(seed);
  const changePct = gauss(r) * 1.4;
  const prevClose = info.price / (1 + changePct / 100);
  // 78 five-minute bars in a session; pin the last value to the current price.
  const raw = walk(seed + 1, 78, prevClose, (changePct / 100) / 78, 0.0018);
  const scale = info.price / raw[raw.length - 1];
  const intraday = raw.map((v) => v * scale);
  return {
    symbol,
    name: info.name,
    price: info.price,
    changePct,
    change: info.price - prevClose,
    volume: Math.round(2e6 + r() * 6e7),
    intraday,
    source: "sample",
  };
}

export function mockQuotes(symbols: string[]) {
  return symbols.map(mockQuote);
}

export function mockWatchlist() {
  return mockQuotes(DEFAULT_WATCHLIST);
}

export function mockIndices() {
  return INDEX_ETFS.map((e) => ({ ...mockQuote(e.symbol), index: e.index }));
}

export function mockHeatmap(): HeatmapStock[] {
  // Sector-level drift so the map shows coherent sector moves, like a real session.
  const sectorDrift = new Map<string, number>();
  return UNIVERSE.map(([symbol, name, sector, capB]) => {
    if (!sectorDrift.has(sector)) sectorDrift.set(sector, gauss(rng(hashString(sector + AS_OF))) * 0.9);
    const own = mockQuote(symbol).changePct * 0.6;
    return { symbol, name, sector, marketCap: capB, changePct: (sectorDrift.get(sector) ?? 0) + own };
  });
}

export function mockWorldMarkets(): WorldMarket[] {
  const base: Omit<WorldMarket, "changePct" | "intraday">[] = [
    { id: "NYC", city: "New York", exchange: "NYSE / Nasdaq", timeZone: "America/New_York", open: "09:30", close: "16:00", proxy: "^GSPC", indexName: "S&P 500" },
    { id: "LON", city: "London", exchange: "LSE", timeZone: "Europe/London", open: "08:00", close: "16:30", proxy: "^FTSE", indexName: "FTSE 100" },
    { id: "TOK", city: "Tokyo", exchange: "TSE", timeZone: "Asia/Tokyo", open: "09:00", close: "15:30", proxy: "^N225", indexName: "Nikkei 225" },
  ];
  return base.map((m) => {
    const q = mockQuote(m.proxy);
    return { ...m, changePct: q.changePct, intraday: q.intraday, price: q.price, source: "sample" as const };
  });
}

export function mockCandles(symbol: string, timeframe: "1D" | "1W" = "1D", count = 260): Candle[] {
  const q = mockQuote(symbol);
  const seed = hashString(symbol + timeframe);
  const r = rng(seed);
  const closes = walk(seed, count, q.price * 0.8, 0.0009, timeframe === "1W" ? 0.035 : 0.017);
  const scale = q.price / closes[closes.length - 1];
  const days = businessDays(AS_OF, count * (timeframe === "1W" ? 5 : 1)).filter((_, i) => timeframe === "1D" || i % 5 === 4);
  let prev = closes[0] * scale;
  return closes.map((c, i) => {
    const close = c * scale;
    const open = prev * (1 + gauss(r) * 0.004);
    const high = Math.max(open, close) * (1 + Math.abs(gauss(r)) * 0.006);
    const low = Math.min(open, close) * (1 - Math.abs(gauss(r)) * 0.006);
    prev = close;
    return {
      time: Date.parse(`${days[i]}T00:00:00Z`) / 1000,
      open,
      high,
      low,
      close,
      volume: Math.round(q.volume * (0.6 + r() * 0.8) * (r() > 0.95 ? 2.5 : 1)),
    };
  });
}

/* ---------------------------------- Strategies ---------------------------------- */

const STRATEGIES: (Strategy & { drift: number; vol: number })[] = [
  { id: "s001", code: "001", name: "Catalyst-Validated Overnight Continuation", description: "Buys catalyst-confirmed momentum names into the close and exits at the next open.", status: "live", allocation: 420_000, benchmark: "SPY", startDate: "2025-01-06", drift: 0.0011, vol: 0.007 },
  { id: "s002", code: "002", name: "Mean Reversion Large Cap", description: "Fades multi-sigma intraday dislocations in S&P 100 names.", status: "live", allocation: 310_000, benchmark: "SPY", startDate: "2025-03-03", drift: 0.0006, vol: 0.006 },
  { id: "s003", code: "003", name: "Energy Flow Momentum", description: "Trades energy equities on tanker flow and chokepoint signals.", status: "live", allocation: 180_000, benchmark: "XLE", startDate: "2025-06-02", drift: 0.0008, vol: 0.011 },
  { id: "s004", code: "004", name: "Earnings Drift", description: "Holds post-earnings surprise names for 5 to 20 days.", status: "paused", allocation: 90_000, benchmark: "SPY", startDate: "2025-02-03", drift: 0.0002, vol: 0.009 },
  { id: "s005", code: "005", name: "Volatility Breakout", description: "Paper-trading breakout entries on range expansion.", status: "paper", allocation: 0, benchmark: "QQQ", startDate: "2026-04-01", drift: 0.0005, vol: 0.012 },
];

function publicStrategy(s: (typeof STRATEGIES)[number]): Strategy {
  const { id, code, name, description, status, allocation, benchmark, startDate } = s;
  return { id, code, name, description, status, allocation, benchmark, startDate };
}

export function mockStrategies(): Strategy[] {
  return STRATEGIES.map(publicStrategy);
}

function equityFor(s: (typeof STRATEGIES)[number]): EquityPoint[] {
  const days = businessDays(AS_OF, 520).filter((d) => d >= s.startDate);
  const seed = hashString(s.id);
  const eq = walk(seed, days.length, 100_000, s.drift, s.vol);
  const bm = walk(hashString(s.benchmark), days.length, 100_000, 0.0004, 0.009);
  return days.map((date, i) => ({ date, equity: eq[i], benchmark: bm[i] }));
}

function tradesFor(s: (typeof STRATEGIES)[number], equity: EquityPoint[]): Trade[] {
  const r = rng(hashString(s.id + "trades"));
  const syms = UNIVERSE.filter(([, , sector]) => (s.id === "s003" ? sector === "Energy" : true)).map((u) => u[0]);
  const trades: Trade[] = [];
  for (let i = equity.length - 1; i > 0 && trades.length < 120; i -= 1 + Math.floor(r() * 3)) {
    const symbol = syms[Math.floor(r() * syms.length)];
    const entry = mockQuote(symbol).price * (0.85 + r() * 0.2);
    const side = r() > 0.25 ? "long" : "short";
    const qty = Math.max(1, Math.round((s.allocation || 50_000) * 0.05 / entry));
    const ret = gauss(r) * 0.02 + s.drift * 8;
    const exit = entry * (1 + (side === "long" ? ret : -ret));
    const open = trades.length < 3 && s.status === "live";
    trades.push({
      id: `${s.id}-t${i}`,
      strategyId: s.id,
      symbol,
      side,
      qty,
      entryTime: `${equity[i - 1].date}T15:5${Math.floor(r() * 10)}:00-05:00`,
      exitTime: open ? null : `${equity[i].date}T09:3${Math.floor(r() * 10)}:00-05:00`,
      entryPrice: entry,
      exitPrice: open ? null : exit,
      pnl: open ? null : (side === "long" ? exit - entry : entry - exit) * qty,
    });
  }
  return trades;
}

const LOG_LINES = ["UNIVERSE SCANNED", "SIGNALS COMPUTED", "CANDIDATES RANKED", "RISK CHECK PASSED", "ORDERS ROUTED TO ALPACA", "FILLS CONFIRMED", "POSITIONS RECONCILED"];

export function mockStrategyDetail(id: string): StrategyDetail | null {
  const s = STRATEGIES.find((x) => x.id === id);
  if (!s) return null;
  const strategy = publicStrategy(s);
  const equity = equityFor(s);
  const trades = tradesFor(s, equity);
  const positions: Position[] = trades
    .filter((t) => t.exitTime === null)
    .map((t) => {
      const price = mockQuote(t.symbol).price;
      return { strategyId: s.id, symbol: t.symbol, qty: t.qty, avgPrice: t.entryPrice, price, pnl: (t.side === "long" ? price - t.entryPrice : t.entryPrice - price) * t.qty };
    });
  const log: LogEntry[] = LOG_LINES.map((message, i) => ({
    time: `15:${String(50 + i).padStart(2, "0")}:0${i}`,
    message: s.status === "paused" && i > 2 ? "STRATEGY PAUSED" : message,
    level: s.status === "paused" && i > 2 ? "warn" : "info",
  }));
  return { strategy, equity, trades, positions, log };
}

export function mockAllStrategyDetails(): StrategyDetail[] {
  return STRATEGIES.map((s) => mockStrategyDetail(s.id)!);
}

/* ------------------------------------ Funds ------------------------------------ */

const INVESTORS = [
  ["inv01", "Oakline Family Trust", "2025-01-06", 400_000],
  ["inv02", "Northgate Partners LP", "2025-01-06", 250_000],
  ["inv03", "J. Alvarez", "2025-03-03", 100_000],
  ["inv04", "M. Chen", "2025-04-01", 75_000],
  ["inv05", "Ridgeway Capital", "2025-06-02", 150_000],
  ["inv06", "S. Okafor", "2025-09-02", 50_000],
  ["inv07", "K. Lindqvist", "2026-01-05", 60_000],
] as const;

export function mockFund(): FundSnapshot {
  const days = businessDays(AS_OF, 500).filter((d) => d >= "2025-01-06");
  const navSeries = walk(hashString("fund-nav"), days.length, 1000, 0.0007, 0.0065);
  const navPerUnit = navSeries[navSeries.length - 1];
  const units = 1060;
  const months: string[] = [];
  for (let y = 2025, m = 1; y < 2026 || (y === 2026 && m <= 12); m++) {
    if (m > 12) { m = 1; y++; }
    months.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  const r = rng(hashString("flows"));
  const strategies = mockStrategies().filter((s) => s.allocation > 0);
  return {
    name: "Depth1.0 Fund I",
    aum: navPerUnit * units,
    navPerUnit,
    units,
    inceptionDate: "2025-01-06",
    nav: days.map((date, i) => ({ date, nav: navSeries[i] })),
    flows: months.map((month, i) => ({
      month,
      subscriptions: i === 0 ? 650_000 : r() > 0.55 ? Math.round(r() * 120_000) : 0,
      redemptions: r() > 0.8 ? Math.round(r() * 60_000) : 0,
    })),
    allocation: strategies.map((s) => ({ strategyId: s.id, amount: s.allocation })),
    fees: { managementPct: 2, performancePct: 20, highWaterMark: Math.max(...navSeries), accruedMgmt: 1840, accruedPerf: 6120 },
  };
}

export function mockInvestors(): Investor[] {
  const fund = mockFund();
  return INVESTORS.map(([id, name, joined, commitment]) => {
    const r = rng(hashString(id));
    const contributed = commitment * (0.8 + r() * 0.2);
    const withdrawn = r() > 0.7 ? Math.round(contributed * 0.1) : 0;
    const startNav = fund.nav.find((p) => p.date >= joined)?.nav ?? fund.nav[0].nav;
    const units = (contributed - withdrawn) / startNav;
    const history = fund.nav
      .filter((p, i) => p.date >= joined && (i === fund.nav.length - 1 || fund.nav[i + 1].date.slice(0, 7) !== p.date.slice(0, 7)))
      .map((p) => ({ date: p.date, balance: units * p.nav }));
    return { id, name, joined, commitment, contributed, withdrawn, units, history };
  });
}

/* ------------------------------------ Alerts ------------------------------------ */

export function mockAlertRules(): AlertRule[] {
  return [
    { id: "a1", kind: "price", target: "NVDA", condition: "Crosses above 190.00", enabled: true },
    { id: "a2", kind: "price", target: "SPY", condition: "Moves more than 2% in a day", enabled: true },
    { id: "a3", kind: "strategy", target: "Strategy 001", condition: "Drawdown exceeds 5%", enabled: true },
    { id: "a4", kind: "strategy", target: "Any strategy", condition: "Stops or errors", enabled: true },
    { id: "a5", kind: "shipping", target: "Strait of Hormuz", condition: "Tanker count 20% below 30-day average", enabled: true },
    { id: "a6", kind: "shipping", target: "Suez Canal", condition: "Laden VLCC transits above normal", enabled: false },
  ];
}

export function mockAlertEvents(): AlertEvent[] {
  return [
    { id: "e1", time: "2026-12-08T14:12:00-05:00", kind: "strategy", message: "Strategy 004 paused by operator", critical: false },
    { id: "e2", time: "2026-12-08T11:40:00-05:00", kind: "shipping", message: "Strait of Hormuz tanker count 22% below 30-day average", critical: true },
    { id: "e3", time: "2026-12-08T10:05:00-05:00", kind: "price", message: "NVDA crossed above 180.00", critical: false },
    { id: "e4", time: "2026-12-05T15:58:00-05:00", kind: "strategy", message: "Strategy 003 drawdown reached 4.1%", critical: true },
    { id: "e5", time: "2026-12-04T09:31:00-05:00", kind: "price", message: "SPY gapped down 1.6% at open", critical: false },
  ];
}

/* ----------------------------------- Shipping ----------------------------------- */


const NAME_A = ["Atlantic", "Pacific", "Nordic", "Ocean", "Gulf", "Eastern", "Silver", "Iron", "Polar", "Coral", "Delta", "Aurora", "Meridian", "Horizon", "Cape", "Star", "Grand", "Arctic", "Sea", "Royal"];
const NAME_B = ["Pioneer", "Spirit", "Voyager", "Glory", "Trader", "Venture", "Dawn", "Crest", "Harmony", "Legend", "Navigator", "Fortune", "Breeze", "Express", "Courage", "Unity", "Endeavour", "Falcon", "Majesty", "Wave"];
const FLAGS = ["PA", "LR", "MH", "SG", "MT", "BS", "GR", "HK", "CY", "NO", "CN", "JP"];
const SPEEDS: Record<VesselType, [number, number]> = { crude: [11, 14], product: [11, 14], lng: [16, 19], lpg: [14, 17], container: [16, 21], bulk: [11, 13.5] };

export function mockFleet(count = 900): Vessel[] {
  const r = rng(hashString("fleet" + AS_OF));
  const totalWeight = LANES.reduce((s, l) => s + l.weight, 0);
  const vessels: Vessel[] = [];
  LANES.forEach((lane, route) => {
    const n = Math.round((lane.weight / totalWeight) * count);
    for (let i = 0; i < n; i++) {
      const type = lane.types[Math.floor(r() * lane.types.length)];
      const classes = SIZE_CLASSES[type];
      const [sizeClass, dwt] = classes[Math.floor(r() * classes.length)];
      const [smin, smax] = SPEEDS[type];
      const progress = r();
      vessels.push({
        mmsi: String(200_000_000 + Math.floor(r() * 599_999_999)),
        imo: String(9_100_000 + Math.floor(r() * 899_999)),
        name: `${NAME_A[Math.floor(r() * NAME_A.length)]} ${NAME_B[Math.floor(r() * NAME_B.length)]}`.toUpperCase(),
        type,
        sizeClass,
        flag: FLAGS[Math.floor(r() * FLAGS.length)],
        dwt: Math.round(dwt * (0.9 + r() * 0.15)),
        laden: progress < 0.5,
        destination: progress < 0.5 ? lane.to : lane.from,
        route,
        progress,
        speedKn: Number((smin + r() * (smax - smin)).toFixed(1)),
      });
    }
  });
  return vessels;
}
