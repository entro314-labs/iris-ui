# StatsBand

A band of three or four headline numbers that count up when scrolled into view, each with a tiny visual that proves it (trend, uptime, distribution or world map) and a context line on hover or focus.

## When to use
- Landing and about pages that back a claim with a few hard numbers: usage, uptime, speed, reach.
- When each number benefits from a small chart rather than a bare figure.
- Not for live dashboards or KPIs that change while you watch: use `MetricCard`, `Sparkline` or the chart components.
- Not for more than four numbers; split them or use a table.

## Usage
```js
const { StatsBand } = window.Arcade;

h(StatsBand, {
  layout: 'divided',
  title: 'Fast, steady and close to your data',
  description: 'Measured across every region from July to September 2026.',
  stats: [
    { value: 1840000, notation: 'compact', decimals: 1, label: 'Questions answered last month', detail: 'Across 3,200 workspaces',
      context: 'Up from 1.1M in June', visual: { kind: 'trend', values: [62, 70, 81, 97, 118, 168] } },
    { value: 99.98, decimals: 2, suffix: '%', label: 'API uptime over 90 days', visual: { kind: 'uptime', days: ninetyDays } },
    { value: 650, suffix: 'ms', label: 'Median time to first token', visual: { kind: 'distribution', bins: [1, 4, 10, 18, 22, 16, 11], max: 2800, marker: 650 } },
    { value: 14, label: 'Data regions', visual: { kind: 'map', points: [[-122.4, 37.8], [-0.1, 51.5], [139.7, 35.7]] } },
  ],
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `stats` | `Stat[]` | 4 sample stats | `{ value, label, prefix?, suffix?, decimals?, notation?: "standard" \| "compact", detail?, context?, visual? }`. Three or four read best. |
| `layout` | `"plain" \| "divided"` | `"plain"` | `plain` floats on whitespace; `divided` sets the stats in a hairline grid ruled above and below. |
| `title` / `description` | `string` | none | Optional heading and supporting line. |
| `duration` | `number` | `1.6` | Seconds each number takes to count up. |
| `locale` | `string` | `"en-US"` | Number formatting locale (fixed so server and client agree). |
| `className` | `string` | none | Extra class. |

`visual` is one of `{ kind: "trend", values }` (sparkline, oldest first), `{ kind: "uptime", days }` (one bar per day as a percentage), `{ kind: "distribution", bins, max, marker }` (histogram with bars below the marker inked) or `{ kind: "map", points: [lng, lat][] }` (dotted world map).

## Notes
- Numbers count up once, the first time 40% of the list is in view; the visual draws in after the number lands.
- `context` replaces `detail` while the stat is hovered or focused, so keep it to one line.
- The list is a `dl`; final values are present for screen readers. Reduced motion shows final numbers and visuals immediately.
- Visuals use `currentColor` and neutral tokens, so they follow the theme.

Source: arc-library `registry/blocks/stats-band`
