# TaskRows

Live status rows for agent tasks — completed, running with a step spinner, failed with retry — each expandable to show its sub-steps.

## When to use

- Show a handful of background agent tasks and their status in a reply or a side panel.
- Use `Capsules` (separate floating rows) in open layouts and `List` (one bordered card with dividers) inside denser panels.
- Not for a single indeterminate wait — use `LoadingState`. Not for a reasoning or tool trace — use `ThinkingState` or `ToolChips`. Not for user-facing onboarding steps — use `OnboardingChecklist` or `Stepper`.

## Usage

```js
const { TaskRows } = window.Iris

h(TaskRows, {
  variant: 'List',
  rows: [
    {
      key: 'verify',
      label: 'Checked open tasks',
      amount: '38 tasks',
      status: 'done',
      details: [{ label: 'Matched owners', meta: '38/38' }],
    },
    {
      key: 'index',
      label: 'Index the project',
      amount: '214 documents',
      status: 'running',
      step: 2,
      details: [{ label: 'Building semantic search', meta: '68%' }],
    },
  ],
  onToggleRow: (key, open) => log(key, open),
})
```

## Props

| Prop          | Type                                                                                                                                                                                                | Default                | Description                                                                                                                                                                                                                                                                                                                 |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`     | `"Capsules" \| "List"`                                                                                                                                                                              | `"Capsules"`           | Row styling.                                                                                                                                                                                                                                                                                                                |
| `rows`        | `{ key: string; label: string; amount?: string; status: "done" \| "running" \| "failed" \| "pending" \| "sequence"; step?: number; details?: { label: string; meta?: string; href?: string }[] }[]` | 3 CapyDB upkeep tasks  | `done` shows a green check and a Completed pill, `running` a spinning ring with `step`, `failed` a red cross and a Failed pill, `pending` an idle ring. `sequence` is the demo's own row: pending → Failed (with retry) → Completed on a fixed timer. A row with `details` opens to show them; one without is a plain line. |
| `labels`      | `Partial<{ completed: string; failed: string }>`                                                                                                                                                    | `Completed` / `Failed` | Pill text.                                                                                                                                                                                                                                                                                                                  |
| `className`   | `string`                                                                                                                                                                                            | —                      | Extra classes on the outer column. It is 440px wide at most by default; a `max-w-*` class replaces that.                                                                                                                                                                                                                    |
| `defaultOpen` | `string[]`                                                                                                                                                                                          | —                      | Keys of the rows that start opened. A row the person toggles keeps their choice.                                                                                                                                                                                                                                            |
| `pills`       | `boolean`                                                                                                                                                                                           | `true`                 | The Completed and Failed pills. Turn them off when the badge says enough, as in a long list.                                                                                                                                                                                                                                |
| `onToggleRow` | `(key: string, open: boolean) => void`                                                                                                                                                              | —                      | Called when a person expands or collapses a row.                                                                                                                                                                                                                                                                            |

## Notes

- With your own `rows`, every row shows the status you give it: map each task to `pending`, `running`, `done` or `failed` and re-render as it changes. Rows keep their place by `key`, so only a new row animates in.
- Without `rows` the block plays its demo once: the row whose `key` is `"index"` opens between about 1.5s and 3.9s, and the `sequence` row resolves at about 5.3s.
- Each row header is a button with `aria-expanded` that toggles its details. The chevron is `aria-hidden`.
- Reads `--surface`, `--inset`, `--line`, `--ink`, `--ink-3`, `--green`/`--green-tint` and `--red`/`--red-tint`, plus `shadow-card`.
