# DiffTable

A small data table that plays an AI-proposed edit (removed rows tinted red, one added row tinted green) and lets people include or exclude each change before applying it.

## When to use
- Review an agent's proposed bulk edit to tabular data row by row before committing it.
- Show the accept flow: changed rows become toggles, the footer counts removals and additions, and "Apply N changes" confirms.
- Not for code changes — use `CodeBlock` with `variant="Diff"`. Not for a general sortable or filterable grid — use `RecordsTable` or `FilterTable`.

## Usage
```js
const { DiffTable } = window.Arcade;

// The demo data is the only fully supported data set (see Notes).
h(DiffTable);
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `rows` | `{ key: string; id: string; dept: string; email: string; removed: boolean }[]` | 3 demo rows | Rows in the table body. `id`, `dept` and `email` fill the three columns, and `removed: true` marks a row for removal. |
| `variant` | `string` | — | Accepted for gallery parity. It has no effect. |

## Notes
- This is mostly a fixed demo. The header ("Proposed menu cleanup"), the column labels (Flavor, Category, Supplier), the added row (Pistachio / Seasonal / maple-orbit) and the toggle state are all hard-coded. The toggles are keyed to `rocky`, `bubblegum` and `pistachio`. Custom `rows` with other keys render but are not marked as included and cannot be toggled. Category dots exist only for `Classic`, `Retro` and `Seasonal`.
- The proposed edit plays once (about 450ms) and settles on the finished diff.
- Changed rows are focusable and toggle with Enter or Space. The added row has `role="checkbox"` with `aria-checked`.
- Reads `--surface`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--red`/`--red-tint`, `--green`/`--green-tint` and the accent `Button`.

Source: beautiful-ui `components/primitives/DiffTable.tsx`
