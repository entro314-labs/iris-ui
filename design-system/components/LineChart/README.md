# LineChart

A multi-series line chart with a gliding crosshair, legend toggles and paths that morph between ranges.

## When to use

- One to three measures over time where the shape of the trend matters more than any single value, such as this period against the previous one.
- A metric card whose headline follows the crosshair: drive it from `onActiveChange`.
- Where a measure is heading: pass `forecast` ranges and the first series runs on as a band that widens and fades with distance.
- Change since a moment that matters, such as a launch: set `baseline` and the first series shades above and below that day's level.
- A goal or budget that holds one value: pass `targets` and the read-out says how far above or below it the first series is.
- A measure with a verdict, such as web vitals: pass `bands` and the plot shades each range, the read-out names the one the value is in, and a single line takes its hue.
- Several measures read at the same moment, such as visitors over latency over errors: give each chart the same `activeIndex` and they scrub together.
- Not for comparing categories or a handful of periods; use `BarChart`. Not for parts of a whole; use `DonutChart`. For a long dense history with zoom, use `BrushChart`.

## Usage

```js
const { LineChart } = window.Iris

const data = [
  { key: '2026-10-19', label: 'Mon 19 Oct', axisLabel: '19 Oct', values: { capydb: 3186, previous: 2702 } },
  { key: '2026-10-20', label: 'Tue 20 Oct', values: { capydb: 3241, previous: 2755 } },
  { key: '2026-10-21', label: 'Wed 21 Oct', axisLabel: '21 Oct', values: { capydb: 3305, previous: 2690 } },
]

h(LineChart, {
  label: 'Daily visitors',
  unit: 'visitors',
  data,
  series: [
    { key: 'capydb', label: 'capydb.dev' },
    { key: 'previous', label: 'capydb.dev, previous 30 days', dashed: true },
  ],
  onActiveChange: (index, datum) => setActive(datum),
})

// Forecast: low/high ranges for the first series after the last datum.
h(LineChart, {
  label: 'notdocs.dev pageviews this month',
  unit: 'pageviews',
  data: soFar,
  series: [{ key: 'pageviews', label: 'Pageviews' }],
  forecast: [{ key: '2026-10-31', label: 'Sat 31 Oct', axisLabel: '31 Oct', low: 22860, high: 29660 }],
})

// Baseline: click or press Enter on a day to measure from it.
h(LineChart, {
  label: 'Daily visitors to capydb.dev',
  data,
  series: [{ key: 'capydb', label: 'capydb.dev' }],
  baseline: from,
  onBaselineChange: (index) => setFrom(index),
})

// Target: a level line the first series is read against.
h(LineChart, {
  label: 'Weekly signups to capydb.dev',
  data: weeks,
  series: [{ key: 'signups', label: 'Signups' }],
  targets: [{ value: 2000, label: 'Goal', tone: 'good' }],
})

// Bands: value ranges with a verdict. Either end may stay open; a value on an edge counts in the band below it.
h(LineChart, {
  label: 'Largest Contentful Paint at the 75th percentile',
  data: lcp,
  series: [{ key: 'lcp', label: 'LCP p75' }],
  unit: 's',
  bands: [
    { to: 2.5, tone: 'good', label: 'Good' },
    { from: 2.5, to: 4, tone: 'warning', label: 'Needs improvement' },
    { from: 4, tone: 'danger', label: 'Poor' },
  ],
})

// Shared crosshair: one index drives every chart; pointer or keyboard on any of them moves it.
const [at, setAt] = useState(null)
const synced = { data: hours, activeIndex: at, onActiveChange: (index) => setAt(index) }
h(LineChart, { ...synced, label: 'Visitors', series: [{ key: 'visitors', label: 'Visitors' }] })
h(LineChart, { ...synced, label: 'Latency, p75', series: [{ key: 'latency', label: 'Latency, p75' }] })
```

## Props

| Prop                                                            | Type                                                           | Default                           | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`                                                          | `{ key; label; axisLabel?; values: Record<string, number> }[]` | required                          | Points in time. `values` holds one number per series key; missing counts as zero. Set `axisLabel` only on dates you want shown.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `series`                                                        | `{ key; label; color?; dashed?; area? }[]`                     | required                          | Lines. The first takes its colour from its values along the chart ramp and a solid area by default; later ones are ink, then neutral steps. `dashed` suits a previous period; a constant goal belongs in `targets`.                                                                                                                                                                                                                                                                                                               |
| `label`                                                         | `string`                                                       | required                          | What is measured; names the chart for assistive technology.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `unit`                                                          | `string`                                                       | `""`                              | Unit after values in the tooltip and table.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `height`                                                        | `number`                                                       | `220`                             | Plot height; width follows the container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `formatValue`                                                   | `(value, series) => string`                                    | grouped in `locale`, one decimal  | Tooltip and table values.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `formatTick`                                                    | `(value) => string`                                            | compact in `locale` (1.2K)        |
| `locale`                                                        | `string`                                                       | `"en-US"`                         | BCP 47 tag the default value and tick formats, and the baseline's percentage, follow (`"el-GR"`: 1.234,5).                                                                                                                                                                                                                                                                                                                                                                                                                        | Value axis ticks. |
| `hiddenSeries` / `defaultHiddenSeries` / `onHiddenSeriesChange` | `string[]` / callback                                          | —                                 | Controlled or initial hidden series keys.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onActiveChange`                                                | `(index, datum) => void`                                       | —                                 | Fires as the crosshair moves and with `null` when it leaves.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `activeIndex`                                                   | `number \| null`                                               | —                                 | Controlled crosshair index. Set it, with `onActiveChange` feeding it back, to scrub several charts together; leave it out and the chart keeps its own.                                                                                                                                                                                                                                                                                                                                                                            |
| `targets`                                                       | `{ value; label; tone? }[]`                                    | —                                 | Level lines for constants such as a goal, labelled at the end the data runs farther from. The value axis always reaches them. `tone` is `"good" \| "warning" \| "danger" \| "neutral"`; without it the line is quiet ink.                                                                                                                                                                                                                                                                                                         |
| `bands`                                                         | `{ from?; to?; tone; label? }[]`                               | —                                 | Shaded value ranges with a verdict; an open end runs to the plot's edge. A value on an edge belongs to the band that ends there (`from < value <= to`); overlapping bands resolve to the later one. Bands do not stretch the value axis. `label` defaults to the tone's word in `labels.tones`.                                                                                                                                                                                                                                   |
| `loading`                                                       | `boolean`                                                      | `false`                           | Dims the current lines while the next range loads, or shows a skeleton with no data.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `legend`                                                        | `boolean`                                                      | on with 2+ series                 | Series toggles above the plot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `curve`                                                         | `"smooth" \| "linear"`                                         | `"linear"`                        | Straight segments, or monotone curves that never overshoot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `forecast`                                                      | `{ key; label; axisLabel?; low; high }[]`                      | —                                 | Points after the data: a band of likely values for the first series, read by the crosshair with a word for how far to trust it.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `todayLabel`                                                    | `string`                                                       | `"Today"`                         | Label on the line where the data ends and the forecast begins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `forecastOdds`                                                  | `(share) => string`                                            | Likely / Possible / A long shot   | Word for a forecast point from its place in the forecast, `0` to `1`.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `baseline` / `defaultBaseline` / `onBaselineChange`             | `number` / `number` / `(index, datum) => void`                 | —                                 | Controlled or initial datum the first series is measured from. Setting either turns the comparison on.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `emptyLabel` / `categoryLabel`                                  | `string`                                                       | "No data for this range" / "Date" | Empty state text; first column of the hidden table.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `labels`                                                        | `Partial<LineChartLabels>`                                     | English                           | Every word the chart draws or announces, given formatted values: `chooseSeries`, `loading`, `explore(label, category)`, `seriesShown(visible, total)`, `range(from, to)`, `latest(series, value)`, `forecast(name)`, `forecastAt(point, range, odds)`, `forecastBy(series, point, range)`, `measuredFrom(point)`, `versus(point)`, `against(change, point)`, `target(name, value)`, `aboveTarget(change, name)`, `belowTarget(change, name)`, `onTarget(name)`, `tones` (`{ good, warning, danger, neutral }`), `rating(series)`. |
| `surface`                                                       | `'plain' \| 'flood'`                                           | `'plain'`                         | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`.                                                                                                                                                                                                                                                                                                                                               |
| `className`                                                     | `string`                                                       | —                                 | Class on the root `figure`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ref`                                                           | `Ref<HTMLElement>`                                             | —                                 | Forwarded to the root `figure`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## Notes

- Keyboard: the plot is a slider. Left/Right (or Down/Up) step points, Page Up/Down jump about a sixth, Home/End go to the ends, Escape releases the crosshair. With a baseline, Enter or Space makes the point under the crosshair the baseline; a click or tap does the same.
- Forecast: the band starts at the last datum, shares the first series' colour and toggle, and thins towards the end. On the forecast, `onActiveChange` reports indexes after the data with a `null` datum, so `index - data.length` is the forecast point. The forecast is in the hidden table and summary.
- Baseline: the first series' area gives way to a fill above the level (series colour) and below it (`--red`), and the line before the baseline steps back. The tooltip and `aria-valuetext` add the signed change and share against the baseline, so the comparison never rests on colour alone; a new baseline is announced politely.
- Targets: a dashed line in its tone on a clear channel, so it reads on the area and off it, drawn in with the series. The tooltip adds a signed gap per target (`vs Goal +285`); `aria-valuetext` says it in words ("285 above Goal"); the summary lists each target and the hidden table adds a column per target. Targets read the first series and go quiet while it is hidden.
- Bands: each range is a flat tint of its verdict hue, with a fine line on the threshold and its name at the side away from it. With exactly one series the line and its area take each band's hue where they run through it; with several, series keep their own colours, since those tell them apart. The tooltip, `aria-valuetext`, summary and a hidden-table column name the band of the first series' value, so the verdict never rests on colour alone.
- Shared crosshair: with `activeIndex` set, pointer and keyboard input only call `onActiveChange`; the chart moves when the new index comes back. Every synced chart shows its own tooltip, inside its own plot, so a stack reads as one column of values at the same moment. A chart with fewer points clamps the index to its last point and does not report it back.
- Accessibility: the figure is named by `label`; a hidden summary and table list every point; legend toggles are buttons with `aria-pressed`. The SVG and tooltip are hidden so values are not read twice.
- Style: Tiles (see `@/lib/tiles`): the first series is a solid area in straight segments whose colour follows the value axis, from `--ramp-low` at its lowest value to `--ramp-high` at its highest. Lines without an area are cased in the surface colour, so they read over it; several areas turn translucent. The value being read stands on a stem through the area, under a ring in its colour.
- `surface: 'flood'` puts the data in white on a card that takes the colour of the first series' value being read, or its latest at rest.
- Motion: keep `key`s stable across ranges so paths morph rather than redraw. A new baseline glides along the line. Reduced motion swaps without animation.
- Axis labels thin to about one per 76px and always keep the newest.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--line`, `--line-strong`, `--ink`, `--ink-2`, `--ink-3` and `--surface`, plus `--red` with a baseline and `--green`, `--orange`, `--red` and `--accent` for target and band tones.
