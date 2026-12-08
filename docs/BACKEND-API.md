# Backend API contract

The dashboard reads everything through `src/lib/data/index.ts`. When `DEPTH_API_URL` is set, each getter calls the Depth1.0 backend at the path below. When it is not set, or a call fails, the page falls back to sample data from `src/lib/data/mock.ts`, so pages never break while the backend is being built.

All responses are JSON. Shapes are the TypeScript types in `src/lib/data/types.ts`. Dates are `YYYY-MM-DD`, times are ISO 8601. If `DEPTH_API_KEY` is set, it is sent as `Authorization: Bearer <key>`.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DASHBOARD_PASSWORD` | Frontend server | Shared password for the whole site. Unset = no password (local development only). |
| `DEPTH_API_URL` | Frontend server | Base URL of the Depth1.0 backend, for example `https://api.example.com/v1`. Unset = sample data. |
| `DEPTH_API_KEY` | Frontend server | Optional bearer token for the backend. |
| `NEXT_PUBLIC_RELAY_WS_URL` | Browser | WebSocket for live quotes. Unset = simulated ticks. |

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
| `GET /shipping/vessels` | `Vessel[]` | Global Shipping |

`Quote.intraday` is the session's closes (5-minute bars are fine) for sparklines. Strategy metrics (Sharpe, drawdown, monthly returns and so on) are computed in `src/lib/metrics.ts` from the daily equity series, so the backend only needs to send `equity: { date, equity, benchmark }[]` and the trades.

### Suggested sources

| Endpoint | Free source |
|---|---|
| Indices, watchlist, quotes | Alpaca IEX stream or Finnhub, through the relay |
| Candles | Alpaca historical bars |
| Heat map | Alpaca multi-symbol snapshots, polled once a minute |
| World markets | EWU and EWJ ETF snapshots as stand-ins for FTSE 100 and Nikkei 225 |
| Vessels | aisstream.io, filtered to tankers, LNG, LPG, container and bulk ship types |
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
