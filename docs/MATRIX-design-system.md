# MATRIX — Industrial Financial Interface

## 1. Core visual identity

Industrial minimalism, modular brutalism and retro-futuristic digital instrumentation, inspired by Nothing OS. The platform should feel like a professional financial instrument: a Bloomberg-style terminal with the precision of a digital watch.

- Rectangular geometry: zero corner radius except circular icon controls and indicator dots.
- Monochromatic hierarchy: black, white, charcoal and grey.
- Digital instrumentation: dot-matrix headline metrics and precise numerical readings.
- Modular architecture: every component occupies a defined rectangular grid.
- Functional decoration: every element communicates information or provides functionality.

## 2. Color system

| Token | Hex |
|---|---|
| Primary background | `#101010` |
| Panel background | `#171717` |
| Elevated surface | `#222222` |
| Structural borders | `#333333` |
| Inactive elements | `#555555` |
| Secondary text | `#999999` |
| Primary text | `#E8E8E8` |
| Inverted surface | `#F5F5F5` |
| Signal red | `#E32B2B` |

Red is the only prominent accent, reserved for losses, critical alerts, risk limits, recording indicators and destructive actions. Positive performance uses white, plus signs and upward arrows. Conventional red/green trading colors may be offered as an optional mode. Never use gradients, glassmorphism, glowing borders or colored shadows.

## 3. Typography

| Purpose | Font |
|---|---|
| Dot-matrix display | Doto |
| Numerical data | IBM Plex Mono |
| Stock tickers | IBM Plex Mono Medium |
| General interface | Space Grotesk |
| Alternative interface | Inter |
| Technical logs | JetBrains Mono |

Use dot-matrix typography for headline prices, equity, clocks and major metrics. Use monospaced text for tickers, tables, timestamps and logs. Use industrial sans serif for navigation and descriptions. Labels should be uppercase with slightly increased letter spacing. Numerical values use tabular numerals to prevent shifting during updates. Never use dot-matrix fonts for dense tables or long paragraphs.

## 4. Layout architecture

Use a rigid Swiss-inspired modular grid combined with rectangular bento-style panels. Panels are rearrangeable and resizable, snapping to the grid.

| Property | Specification |
|---|---|
| Desktop grid | 12 columns |
| Panel spacing | 4–8px |
| Internal padding | 16–24px |
| Border radius | 0px |
| Panel border | 1px solid charcoal |
| Collapsed sidebar | 64px |
| Header | 48–56px |
| Spacing system | Multiples of 4px |
| Shadows | None |

```text
+--------------------------------------------------------------+
| MATRIX.                                      MARKET OPEN    |
+------+------------------+------------------+----------------+
| NAV  | EQUITY           | DAILY P&L        | BUYING POWER   |
|      +------------------+------------------+----------------+
|      | MAIN PRICE CHART                    | WATCHLIST      |
|      |                                     |                |
|      |                                     |                |
|      +--------------------------+----------+----------------+
|      | STRATEGY PERFORMANCE     | EXECUTION LOG             |
+------+--------------------------+---------------------------+
```

The portfolio module features a large dot-matrix equity value, daily change, dotted equity sparkline and a bottom row of positions, buying power and win rate.

## 5. Chart design system

All charts use square geometry, subdued gridlines, monospaced axis labels, flat surfaces and high-contrast data. No artificial smoothing of financial data. The following are visual specifications, not live market data.

### 5.1 Candlestick chart

Bullish candles have solid white rectangular bodies. Bearish candles have hollow or charcoal bodies with white outlines; red is optional. Wicks are thin, sharp lines. Gridlines are faint and dotted. Show time on the horizontal axis and prices on the right. The current price is indicated by a dashed horizontal line and rectangular price label.

### 5.2 Line chart

Evenly spaced white dots form the trend line, inspired by the reference weather widget. Use dotted lines for compact overview widgets and thin solid lines for detailed zoomable charts. Connect observations without artificial curve smoothing.

### 5.3 Area chart

Use a thin white outline and uniform halftone dot pattern or flat dark-grey fill beneath the line. No gradient fills. Suitable for cumulative returns and portfolio equity.

### 5.4 Bar chart

Solid rectangular bars with perfectly square corners. Historical or unselected bars appear grey; the active bar appears white. Consistent widths and spacing, inspired by the screen-time reference.

### 5.5 Volume chart

Dense, narrow rectangular bars with consistent spacing. Unusual volume spikes appear white. Place directly beneath the price chart with a shared time axis.

### 5.6 Profit and loss chart

A central zero baseline separates profits and losses. Profits extend upward in white; losses extend downward in signal red. Use square bars and minimal labels.

### 5.7 Portfolio allocation chart

A segmented monochrome ring with hard-edged divisions and a central numerical reading. Use distinguishable grayscale segments and directly labeled percentages. Prefer a horizontal segmented rectangular allocation bar when strict rectangular geometry is required.

### 5.8 Market heatmap

Tightly arranged rectangular tiles sized by market capitalization. Positive returns use increasing brightness; negative returns use increasing red intensity. Center tickers and signed percentages inside each block with appropriate text contrast.

### 5.9 Scatter plot

Small white and grey dots represent observations. Selected observations are larger; flagged outliers appear red. Regression lines are thin and dashed. Suitable for risk-versus-return and quantitative analysis.

### 5.10 Drawdown chart

An inverted area chart descending from a zero baseline. Use muted dark-red fill (`#381C1C`) and a thin red outline. Risk thresholds appear as dashed horizontal lines.

### 5.11 Order book depth chart

Use sharp staircase geometry instead of smooth curves. Bid and ask regions use contrasting fills: neutral grey and muted red. Clearly separate the regions at the market spread and label both sides.

### 5.12 Histogram

Adjacent rectangular bins show return distributions, volatility or execution slippage. Negative return bins use muted red; the most frequent bin may be highlighted in white. Include a zero reference line where appropriate.

### 5.13 Sparkline charts

Tiny dot-matrix trend charts embedded in watchlists, tables and position summaries. No axes, backgrounds or legends. Positive trends use white and negative trends may use red.

### 5.14 Performance gauges

Segmented rectangular indicators inspired by battery meters. Active segments illuminate in white; inactive segments remain charcoal. Use for win rate, model confidence, margin utilization, risk exposure and system health. Display the exact numerical value above the indicator.

## 6. Additional financial charts

| Chart type | Visual treatment |
|---|---|
| Box plot | Hollow rectangular boxes with thin whiskers |
| Waterfall | Floating rectangular blocks with dashed connectors |
| Correlation matrix | Square grayscale cells with numerical coefficients |
| Monte Carlo simulation | Thin grey paths with prominent white median path |
| Efficient frontier | White scatter points and thin frontier line |
| MACD | Rectangular histogram with contrasting solid and dotted lines |
| RSI | Thin white line with dashed 30/70 thresholds |
| Bollinger Bands | Thin grey boundaries with subtle stippled fill |
| VWAP | White dashed overlay on main price chart |
| Volume profile | Horizontal rectangular bars attached to price axis |
| Trade timeline | Rectangular event markers on horizontal timeline |
| Strategy comparison | White, grey and dashed lines with direct labels |
| Economic calendar | Rigid rectangular rows with circular impact indicators |

## 7. Buttons and interactive controls

Circular icon buttons are the only rounded interface controls. Use simple line icons for charts, alerts, scanner, orders, automation and settings. Inactive controls have black backgrounds and white icons; active controls invert to white backgrounds and black icons.

Text buttons remain rectangular:

| Action | Treatment |
|---|---|
| BUY / LONG | White background, black text |
| SELL / SHORT | Charcoal background, white text, grey border |
| RUN BACKTEST | Charcoal background, white text |
| STOP TRADING | Signal-red background, white text |

Hover states slightly increase brightness. Active states invert colors. Keyboard focus uses a thin high-contrast outline, never a glow.

## 8. Trading tables

Tables resemble professional terminal output: compact rows, uppercase headings, aligned monospaced numerical columns and subtle horizontal separators. Negative P&L is red; positive P&L is white with an explicit plus sign.

Illustrative example:

| SYMBOL | QTY | PRICE | P&L |
|---|---:|---:|---:|
| NVDA | 20 | 184.62 | +84.20 |
| AAPL | 10 | 248.31 | +32.80 |
| TSLA | 15 | 342.80 | -42.60 |
| MSFT | 08 | 428.20 | +21.40 |
| AMD | 25 | 162.45 | +62.25 |

Avoid oversized rows, alternating bright backgrounds, excessive vertical borders, colored ticker badges and unnecessary icons.

## 9. AI trading and strategy modules

AI modules should feel like computational instruments rather than conventional chatbots. Use terminal-style execution logs, segmented progress indicators, structured outputs, numerical confidence scores and explicit system states.

Example strategy module (illustrative, not verified live results):

```text
STRATEGY 001                              RUNNING
CATALYST-VALIDATED OVERNIGHT CONTINUATION
-------------------------------------------------
WIN RATE          PROFIT FACTOR
87.6%             1.70
TOTAL TRADES      MAX DRAWDOWN
187               0.86%
-------------------------------------------------
MODEL CONFIDENCE / 84%
[||||||||||||||||||||||||||||||||||......]
-------------------------------------------------
15:50:01  UNIVERSE SCANNED
15:51:42  CATALYSTS VALIDATED
15:53:18  CANDIDATES RANKED
15:55:00  AWAITING EXECUTION
```

## 10. Animations and motion

| Interaction | Animation |
|---|---|
| Price update | Instant numerical replacement |
| Dot-matrix value update | Individual dots switch on and off |
| Button hover | 100ms brightness transition |
| Button press | Immediate color inversion |
| Panel loading | Sequential dot-matrix animation |
| Chart update | New data enters from right |
| Panel opening | Short linear slide |
| Critical alert | Brief red indicator pulse |
| Tab switching | Immediate content replacement |
| Progress | Individual rectangular segments illuminate |

Avoid spring animations, bouncing elements, excessive transitions, animated gradients and elastic movement.

## 11. CSS design tokens

```css
:root {
  --background: #101010;
  --surface: #171717;
  --surface-elevated: #222222;
  --border: #333333;
  --inactive: #555555;
  --text-primary: #E8E8E8;
  --text-secondary: #999999;
  --text-inverted: #101010;
  --positive: #E8E8E8;
  --negative: #E32B2B;
  --accent: #E32B2B;
  --font-display: "Doto", monospace;
  --font-data: "IBM Plex Mono", monospace;
  --font-interface: "Space Grotesk", sans-serif;
  --radius: 0px;
  --radius-icon: 50%;
  --border-width: 1px;
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --grid-gap: 8px;
  --sidebar-width: 64px;
  --header-height: 56px;
  --transition-fast: 100ms linear;
  --transition-normal: 150ms linear;
  --shadow: none;
}
* { border-radius: 0; box-shadow: none; }
.icon-button { border-radius: 50%; }
.numeric-data {
  font-family: var(--font-data);
  font-variant-numeric: tabular-nums;
}
.display-metric {
  font-family: var(--font-display);
  font-weight: 700;
}
.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  padding: var(--space-md);
}
```

## 12. Strict design restrictions

- No rounded cards, inputs or text buttons.
- No pill-shaped status badges.
- No gradients or glassmorphism.
- No purple or blue AI-themed accents.
- No neon outlines or glowing charts.
- No decorative illustrations.
- No excessive whitespace that reduces information density.
- No multicolored charts without analytical justification.
- No floating panels with drop shadows.
- No artificially interpolated financial charts.
- No oversized marketing-style headings inside the terminal.
- No dot-matrix typography for long paragraphs or dense tables.

## Final design direction

**MATRIX — Industrial Financial Interface / Version 1.0**

MONOCHROMATIC / DOT-MATRIX / GRID-ALIGNED / DATA-FIRST / ZERO RADIUS / PRECISION BUILT

The ultimate objective is a trading platform that looks like a dedicated piece of financial hardware running inside a browser. Every component should feel engineered rather than decorated.

The MATRIX name, exact fonts, color values and chart conventions are proposed design decisions based on the reference images. Interactive previews from the original response are represented here by written specifications and text wireframes so this Markdown file remains portable.
