# MetricsSection

A metrics section: the period, a ruled row of headline numbers each with its change, and the trend underneath as a line chart.

## When to use

- A dashboard's overview, a public stats page, or a report's first screen.
- Four numbers that share a period, with the one trend that explains them.
- Not for numbers that count up as a landing page scrolls; use `StatsBand`. For a single number with context, use `MetricCard`.

## Usage

```js
const { MetricsSection } = window.Iris

h(MetricsSection, {
  title: 'Insights',
  range: { start: '8 Oct', end: '21 Oct' },
  metrics: [{ key: 'visitors', label: 'Visitors', value: '6,985', change: 12.4 }],
  data: days, // LineChart data
  series: [{ key: 'visitors', label: 'Visitors' }],
})
```

## Props

| Prop         | Type                                                      | Default            | Description                                                                                                                                                                    |
| ------------ | --------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`      | `string`                                                  | `"Insights"`       | The heading.                                                                                                                                                                   |
| `range`      | `{ start: string; end: string }`                          | demo period        | The period, set beside the title.                                                                                                                                              |
| `metrics`    | `{ key; label; value: string; change: number \| null }[]` | Entrolytics demo   | Up to four numbers, already formatted. `change` is a percent; null hides it.                                                                                                   |
| `data`       | `LineChartDatum[]`                                        | demo days          | The trend. Empty shows `emptyLabel`.                                                                                                                                           |
| `series`     | `LineChartSeries[]`                                       | visitors, sessions | The lines.                                                                                                                                                                     |
| `chartLabel` | `string`                                                  | —                  | Names the chart for assistive technology.                                                                                                                                      |
| `emptyLabel` | `string`                                                  | —                  | Shown when there are no points.                                                                                                                                                |
| `surface`    | `'plain' \| 'flood'`                                      | `'plain'`          | `flood` makes the whole card, numbers and chart together, take the ramp colour of the value being read: the first series on the latest day, or on the day under the crosshair. |

## Notes

- A change assumes higher is better: a rise is green, a fall red. The arrow and the screen-reader text ("Up by 12.4% on the previous period") carry the direction too.
- Four columns, two below 640px of container width. The chart is Iris's `LineChart`, so it scrubs and toggles series.
- `surface: 'flood'` floods one card, not the chart inside it. Rises and falls are both white there, so the arrow carries the direction.
