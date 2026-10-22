# MetricCard

A compact card for one number with its label, context line and an optional change chip; the value rolls in like an odometer.

## When to use
- KPI rows on dashboards: active users, revenue, latency.
- When a number needs a short explanation ("Across all paid plans") to be read correctly.
- Use **AnimatedCounter** on its own for an inline number, **Sparkline** when the trend shape matters, and **Card** for non-numeric content.

## Usage
```js
const { MetricCard } = window.Arcade;

h(MetricCard, { label: "Active workspaces", value: 12480, context: "Across all paid plans", change: "+8.2%" });
h(MetricCard, { label: "Median response", value: 340, suffix: "ms", context: "Last 7 days, p50", change: "-42ms" });
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | — (required) | What the number measures. |
| `value` | `number` | — (required) | The figure. Formatted with en-US grouping and no decimals. |
| `suffix` | `string` | — | Unit after the value, e.g. `"ms"` or `"%"`. |
| `context` | `string` | — (required) | Short line under the value: period, scope or comparison. |
| `change` | `string` | — | Change chip. A leading `+` renders it as up (green), a leading `-` or `−` as down (red). |

## Notes
- The value rolls up from zero the first time the card scrolls into view, and later changes roll in the direction they moved.
- `value` is shown without decimals; round or rescale (e.g. seconds to ms) before passing fractional values.
- Changed label, context and change text rise in from the side the number moved; all motion collapses to a fade under reduced motion.
- Reads `--surface`, `--border`, `--foreground`, `--text-secondary`, `--success`, `--danger`.

Source: arc-library `registry/components/metric-card`
