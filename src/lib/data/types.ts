/**
 * Shared data shapes. These are the contract between the dashboard and the
 * Depth1.0 backend (see docs/BACKEND-API.md). Mock data in ./mock.ts follows
 * the same shapes so switching to the real backend needs no page changes.
 */

export type Quote = {
  symbol: string;
  name: string;
  price: number;
  /** Change since previous close, in percent. */
  changePct: number;
  /** Absolute change since previous close. */
  change: number;
  volume: number;
  /** Intraday closes for sparklines. */
  intraday: number[];
  /** "live" from a market data feed, "sample" when the feed was unavailable. */
  source?: "live" | "sample";
};

export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };

export type HeatmapStock = {
  symbol: string;
  name: string;
  sector: string;
  /** Market cap in billions USD. */
  marketCap: number;
  changePct: number;
  source?: "live" | "sample";
};

export type WorldMarket = {
  id: "NYC" | "LON" | "TOK";
  city: string;
  exchange: string;
  timeZone: string;
  /** Local session times, 24h "HH:MM". */
  open: string;
  close: string;
  /** Index symbol used for the market's performance (Yahoo format, e.g. ^FTSE). */
  proxy: string;
  indexName: string;
  changePct: number;
  intraday: number[];
  price?: number;
  source?: "live" | "sample";
};

export type StrategyStatus = "live" | "paused" | "paper";

export type Strategy = {
  id: string;
  code: string;
  name: string;
  description: string;
  status: StrategyStatus;
  allocation: number;
  benchmark: string;
  startDate: string;
};

export type EquityPoint = { date: string; equity: number; benchmark: number };

export type Trade = {
  id: string;
  strategyId: string;
  symbol: string;
  side: "long" | "short";
  qty: number;
  entryTime: string;
  exitTime: string | null;
  entryPrice: number;
  exitPrice: number | null;
  pnl: number | null;
};

export type Position = {
  strategyId: string;
  symbol: string;
  qty: number;
  avgPrice: number;
  price: number;
  pnl: number;
};

export type LogEntry = { time: string; message: string; level: "info" | "warn" | "error" };

export type StrategyDetail = {
  strategy: Strategy;
  equity: EquityPoint[];
  trades: Trade[];
  positions: Position[];
  log: LogEntry[];
};

export type FundSnapshot = {
  name: string;
  aum: number;
  navPerUnit: number;
  units: number;
  inceptionDate: string;
  nav: { date: string; nav: number }[];
  flows: { month: string; subscriptions: number; redemptions: number }[];
  allocation: { strategyId: string; amount: number }[];
  fees: { managementPct: number; performancePct: number; highWaterMark: number; accruedMgmt: number; accruedPerf: number };
};

export type Investor = {
  id: string;
  name: string;
  joined: string;
  commitment: number;
  contributed: number;
  withdrawn: number;
  units: number;
  /** Capital account history, month end. */
  history: { date: string; balance: number }[];
};

export type VesselType = "crude" | "product" | "lng" | "lpg" | "container" | "bulk";

export type Vessel = {
  mmsi: string;
  imo: string;
  name: string;
  type: VesselType;
  sizeClass: string;
  flag: string;
  dwt: number;
  laden: boolean;
  destination: string;
  /** Index into the route list in ./shipping.ts. */
  route: number;
  /** 0..1 progress along the route at the reference time. */
  progress: number;
  speedKn: number;
};

export type AlertRule = {
  id: string;
  kind: "price" | "strategy" | "shipping";
  target: string;
  condition: string;
  enabled: boolean;
};

export type AlertEvent = { id: string; time: string; kind: AlertRule["kind"]; message: string; critical: boolean };
