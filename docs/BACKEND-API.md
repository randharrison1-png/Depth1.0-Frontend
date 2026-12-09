# Backend API contract

The dashboard reads everything through `src/lib/data/index.ts`.

- **Market data is live today** without the backend: `src/lib/market` uses Alpaca (when `ALPACA_API_KEY_ID` and `ALPACA_API_SECRET_KEY` are set) for US stocks and Yahoo Finance's public chart endpoint for indices and as the keyless default. Browsers poll `/api/quotes` every 15 seconds. A symbol whose feed fails shows a sample value and is marked SAMPLE.
- **Signals** (`src/lib/indicators.ts`, `src/lib/signals.ts`): EMA, SMA, VWAP, Bollinger, RSI, MACD, ATR, stochastic and OBV are computed in the dashboard from the live candles. The /signals page scans every tracked stock every 15 minutes.
- **Research data** (`src/lib/data/research.ts`): news, fundamentals, earnings and US economic data come from Finnhub, Alpha Vantage and Yahoo. Rates, VIX, oil, gold and FX come from Yahoo with no key. Panels whose key is missing show N/A with the variable to add.
- **Strategies, fund, investors and alerts** come only from the backend. Until `DEPTH_API_URL` is set those pages show N/A.

All responses are JSON. Shapes are the TypeScript types in `src/lib/data/types.ts`. Dates are `YYYY-MM-DD`, times are ISO 8601. If `DEPTH_API_KEY` is set, it is sent as `Authorization: Bearer <key>`.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DASHBOARD_PASSWORD` | Frontend server | Shared password for the whole site. Unset = no password (local development only). |
| `DEPTH_API_URL` | Frontend server | Base URL of the Depth1.0 backend, for example `https://api.example.com/v1`. Unset = strategies and funds show N/A. |
| `ALPACA_API_KEY_ID`, `ALPACA_API_SECRET_KEY` | Frontend server | Optional. Alpaca market data for US stocks; without them Yahoo Finance is used. |
| `FINNHUB_API_KEY` | Frontend server | Optional, free at finnhub.io. Company and market news, earnings calendar, backup fundamentals. Without it, headlines come from Yahoo and the calendar from Alpha Vantage. |
| `ALPHA_VANTAGE_API_KEY` | Frontend server | Optional, free at alphavantage.co (25 calls a day). Ticker fundamentals, earnings history, Fed funds, CPI and unemployment, cached for a day. |
| `DEPTH_API_KEY` | Frontend server | Optional bearer token for the backend. |
| `NEXT_PUBLIC_RELAY_WS_URL` | Browser | Optional WebSocket for streaming quotes. Unset = poll `/api/quotes` every 15 seconds. |

Data-provider keys (Alpaca, Finnhub, Alpha Vantage, aisstream.io) live only in the backend or relay, never in this app.

## REST endpoints

| Method and path | Returns | Used by |
|---|---|---|
| `GET /strategies` | `Strategy[]` | Strategies list |
| `GET /strategies?include=equity,trades,positions,log` | `StrategyDetail[]` | Overview, Strategies scoreboard |
| `GET /strategies/{id}` | `StrategyDetail` | Strategy page |
| `GET /fund` | `FundSnapshot` | Overview, Funds |
| `GET /fund/investors` | `Investor[]` | Funds |
| `GET /alerts` | `{ rules: AlertRule[], events: AlertEvent[] }` | Overview, Alerts |
| `GET /market/indices` | `(Quote & { index: string })[]` for SPY, QQQ, IWM, DIA | Overview, Markets |
| `GET /market/watchlist` | `Quote[]` (up to 50 symbols) | Overview, Markets |
| `GET /market/quotes?symbols=A,B` | `Quote[]` | Markets |
| `GET /market/quotes/{symbol}` | `Quote` | Ticker page |
| `GET /market/candles/{symbol}?timeframe=1D\|1W` | `Candle[]` (time in Unix seconds) | Ticker page |
| `GET /market/heatmap` | `HeatmapStock[]` for S&P 500 constituents | Overview, Markets |
| `GET /market/world` | `WorldMarket[]` for NYC, LON, TOK | Markets |

`Quote.intraday` is the session's closes (5-minute bars are fine) for sparklines. Strategy metrics (Sharpe, drawdown, monthly returns and so on) are computed in `src/lib/metrics.ts` from the daily equity series, so the backend only needs to send `equity: { date, equity, benchmark }[]` and the trades.

### Suggested sources

| Endpoint | Free source |
|---|---|
| Indices, watchlist, quotes | Alpaca IEX stream or Finnhub, through the relay |
| Candles | Alpaca historical bars |
| Heat map | Alpaca multi-symbol snapshots, polled once a minute |
| World markets | EWU and EWJ ETF snapshots as stand-ins for FTSE 100 and Nikkei 225 |
| Vessels | The frontend reads free live AIS itself (`/api/globe/ships`): Open Waters AIS for the main shipping areas worldwide (optional `OPENWATERS_TOKEN`), plus Fintraffic Digitraffic for the Baltic. |
| Strategies, fund, investors | The backend's own database and the Alpaca trading account |

## Live WebSocket (relay)

The browser connects to `NEXT_PUBLIC_RELAY_WS_URL` and sends:

```json
{ "type": "subscribe", "symbols": ["AAPL", "NVDA"] }
```

The relay pushes:

```json
{ "type": "quote", "symbol": "AAPL", "price": 261.2 }
```

Planned message types for later: `{ "type": "vessel", "mmsi": "...", "lat": 0, "lng": 0, "speedKn": 0, "heading": 0 }` for AIS positions and `{ "type": "alert", ... }` for new alerts.
