# Depth1.0 Frontend

Dashboard for market information, strategy tracking and investor funds. Next.js (App Router) + TypeScript + Tailwind CSS v4.

## Design system: MATRIX

The visual language is **MATRIX — Industrial Financial Interface**. The full spec lives in [`docs/MATRIX-design-system.md`](docs/MATRIX-design-system.md).

| Where | What |
|---|---|
| `src/styles/tokens.css` | CSS variables: colors, fonts, spacing, motion. The single source of truth. |
| `src/app/globals.css` | Maps tokens into Tailwind (`bg-surface`, `text-secondary`, `font-data`, …), zero-radius reset, `.panel`, `.label`, `.numeric-data`, `.display-metric`, `.halftone`. |
| `src/lib/theme.ts` | The same tokens in TypeScript for canvas/WebGL chart libraries, plus `chartTheme()` and `formatSigned()`. |
| `src/components/matrix/` | Panel, Button, IconButton, Gauge, StatusIndicator, Metric, DotLine (sparkline/line/area), PnlBars, PositionsTable, Clock. |
| `src/app/theme/page.tsx` | Theme preview page at `/theme`. All figures on it are sample data. |

Fonts are loaded with `next/font`: Doto (dot-matrix headlines), IBM Plex Mono (numbers, tickers), Space Grotesk (interface), JetBrains Mono (logs).

Ground rules: no border radius except round icon buttons and dots, no shadows, no gradients, red only for losses and alerts, tabular numerals for all numbers, and dot-matrix type only for headline metrics. Set `data-color-mode="classic"` on `<html>` for conventional green gains.

## Pages

| Route | Page |
|---|---|
| `/` | Overview: fund equity, daily P&L, strategy health, indices, strategies, watchlist, heat map, energy, alerts |
| `/shipping` | 3D globe with live AIS ships (dead-reckoned between reports), live data layers, vessel details and search |
| `/markets` | US indices, S&P 500 heat map, movers, New York / London / Tokyo panel, commodities, watchlist |
| `/markets/[symbol]` | Ticker page: candles with volume and SMA, returns, key stats |
| `/strategies`, `/strategies/[id]` | Scoreboard, comparison and correlation; per-strategy equity, drawdown, monthly returns, distribution, rolling Sharpe, positions, log, trades |
| `/funds` | AUM, NAV, allocation, fees, capital flows, investor accounts |
| `/alerts`, `/settings` | Alert rules and history; data feed status, color mode |
| `/login` | Shared password page |

## Data

Pages read data through `src/lib/data/index.ts`. Market data (indices, heat map, world markets, quotes, candles) is live from Yahoo Finance, or Alpaca when its keys are set. News, fundamentals, earnings and US economic data come from Finnhub and Alpha Vantage free keys (`FINNHUB_API_KEY`, `ALPHA_VANTAGE_API_KEY`), with Yahoo as the keyless fallback for headlines. Strategies, funds and alerts show **N/A** until `DEPTH_API_URL` points at the Depth1.0 backend. The backend contract, environment variables and live WebSocket format are in [`docs/BACKEND-API.md`](docs/BACKEND-API.md).

Set `DASHBOARD_PASSWORD` in the hosting environment to turn on the password page. Ships come from Open Waters (openwaters.io) and Digitraffic. Set `OPENWATERS_TOKEN` (Open Waters World plan) to cover the whole globe instead of the preset shipping areas. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (a free Supabase project with `supabase/ship_memory.sql` applied) to remember ships for 24 hours after they leave receiver range.

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```
