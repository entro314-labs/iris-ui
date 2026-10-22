# UsageMeter

A segmented meter that shows what fills a fixed allowance, how much is free, and how close it is to the limit.

## When to use
- Plan allowances such as storage, seats, or monthly tokens, broken down by what uses them.
- Billing and settings pages where people decide what to clean up or whether to upgrade.
- Not for task completion: use `Progress`. Not for a single metric over time: use `MetricCard` or a chart.

## Usage
```js
const { UsageMeter } = window.Arcade;

h(UsageMeter, {
  label: 'Workspace storage',
  unit: 'GB',
  limit: 100,
  segments: [
    { id: 'docs', label: 'Documents', value: 38.4 },
    { id: 'embed', label: 'Embeddings', value: 21.7 },
    { id: 'logs', label: 'Logs', value: 9.2 }
  ]
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | — | Required. What is measured. |
| `segments` | `{ id: string; label: string; value: number }[]` | — | Required. Used amounts in display order; up to four read clearly. Keep ids stable so segments re-flow when values change. |
| `limit` | `number` | — | Required. The plan limit, in the same unit. |
| `unit` | `string` | `""` | Unit shown after numbers. |
| `decimals` | `number` | `1` | Digits after the decimal point. |
| `freeLabel` | `string` | `"Free"` | Legend label for the remaining space. |
| `overLabel` | `string` | `"Over limit"` | Label for usage past the limit. |
| `warnAt` | `number` | `0.9` | Share of the limit at which the badge switches to "Almost full". |

## Notes
- The status badge reads "{n} free", "Almost full", or "{n} over"; status changes are announced through a polite live region.
- The bar is an image with a full text summary; legend items are buttons (`aria-pressed`) that highlight and pin their segment.
- Segment widths and numbers spring to new values; reduced motion updates instantly.
- Reads `--accent` (and tints of it for later segments), `--danger`, `--surface`, `--surface-muted`, `--foreground`, `--text-secondary`.

Source: arc-library `registry/components/usage-meter`
