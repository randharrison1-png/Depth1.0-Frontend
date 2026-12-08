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
| `src/app/page.tsx` | Theme preview page. All figures on it are sample data. |

Fonts are loaded with `next/font`: Doto (dot-matrix headlines), IBM Plex Mono (numbers, tickers), Space Grotesk (interface), JetBrains Mono (logs).

Ground rules: no border radius except round icon buttons and dots, no shadows, no gradients, red only for losses and alerts, tabular numerals for all numbers, and dot-matrix type only for headline metrics. Set `data-color-mode="classic"` on `<html>` for conventional green gains.

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```
