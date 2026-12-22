# StatsBand

A band of three or four headline numbers that count up when scrolled into view, each with a tiny visual that proves it (trend, uptime, distribution or world map) and a context line on hover or focus.

## When to use

- Landing and about pages that back a claim with a few hard numbers: usage, uptime, speed, reach.
- When each number benefits from a small chart rather than a bare figure.
- Not for live dashboards or KPIs that change while you watch: use `MetricCard`, `Sparkline` or the chart components.
- Not for more than four numbers; split them or use a table.

## Usage

```js
const { StatsBand } = window.Iris

h(StatsBand, {
  layout: 'divided',
  title: 'Verification at a glance',
  description: 'Rentals GR workspace, sessions from 1 to 22 Oct 2026.',
  stats: [
    {
      value: 1284,
      label: 'Sessions this month',
      detail: 'Rentals GR workspace',
      context: 'Up from 1,090 in September',
      visual: { kind: 'trend', values: [612, 701, 820, 958, 1090, 1284] },
    },
    {
      value: 99.9,
      decimals: 1,
      suffix: '%',
      label: 'Webhook deliveries on the first try',
      visual: { kind: 'uptime', days: ninetyDays },
    },
    {
      value: 6,
      suffix: 'min',
      label: 'Median time to decision',
      visual: { kind: 'distribution', bins: [4, 12, 19, 16, 11, 8, 6], max: 14, marker: 6 },
    },
    {
      value: 7,
      label: 'Countries verified',
      visual: {
        kind: 'map',
        points: [
          [23.7, 38],
          [21, 52.2],
          [12.5, 41.9],
        ],
      },
    },
  ],
})
```

## Props

| Prop                    | Type                   | Default                                      | Description                                                                                                                                     |
| ----------------------- | ---------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `stats`                 | `Stat[]`               | 4 sample stats from an ErmisAI newsroom desk | `{ value, label, prefix?, suffix?, decimals?, notation?: "standard" \| "compact", detail?, context?, visual? }`. Three or four read best.       |
| `layout`                | `"plain" \| "divided"` | `"plain"`                                    | `plain` floats on whitespace; `divided` sets the stats in a hairline grid ruled above and below.                                                |
| `title` / `description` | `string`               | none                                         | Optional heading and supporting line.                                                                                                           |
| `duration`              | `number`               | `1.6`                                        | Seconds each number takes to count up.                                                                                                          |
| `locale`                | `string`               | `"en-US"`                                    | Number formatting locale (fixed so server and client agree).                                                                                    |
| `label`                 | `string`               | `"Key numbers"`                              | Accessible name of the band when it has no `title`.                                                                                             |
| `bare`                  | `boolean`              | `false`                                      | Drops the band's own page frame (the `page` ground, 1120px width, gutters and vertical padding), for a band inside a page that already has one. |
| `surface`               | `'plain' \| 'flood'`   | `'plain'`                                    | `flood` makes the band a card of its own in the middle colour of the ramp, with the numbers and visuals in white. Do not wrap it in a `Card`.   |
| `className`             | `string`               | none                                         | Extra class.                                                                                                                                    |

`visual` is one of `{ kind: "trend", values }` (solid area, oldest first), `{ kind: "uptime", days }` (one tile per day as a percentage, read down each column), `{ kind: "distribution", bins, max, marker }` (histogram with the bins below the marker coloured) or `{ kind: "map", points: [lng, lat][] }` (tiled world map; points close enough to share a tile warm it).

## Notes

- Numbers count up once, the first time 40% of the list is in view; the visual draws in after the number lands.
- `context` replaces `detail` while the stat is hovered or focused, so keep it to one line.
- The list is a `dl`; final values are present for screen readers. Reduced motion shows final numbers and visuals immediately.
- Style: Tiles (see `@/lib/tiles`): every visual is made of solid blocks. The trend, the histogram and the map take the ramp's colours by value; a full day in the uptime grid is green, a day with downtime orange and shorter. While a stat is hovered or focused, the visuals of the others step back.
- `surface: 'flood'` keeps one colour, since the stats share no scale, and draws what stands out (the trend's edge, days with downtime, the bins below the marker, the points) in white on faint tiles.
- The layout follows the band's own width (container queries at 800 and 520 px), not the viewport.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--green`, `--orange`, `--line`, `--line-strong`, `--page`, `--surface`, `--ink`, `--ink-2` and `--ink-3`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
