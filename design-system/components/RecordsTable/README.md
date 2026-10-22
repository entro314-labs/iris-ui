# RecordsTable

A CRM-style AI spreadsheet of company records with coloured tags, last-interaction dates, connection strength and links, plus property popovers and an AI column that fills row by row.

## When to use
- Show a list of accounts or contacts that people scan, sort and select, with relationship health at a glance.
- Demonstrate AI enrichment: adding a property from the + header runs a calculation that resolves cell by cell.
- Not for a short status-filtered task list — use `FilterTable`. Not for generic tabular data with your own columns — use `SortableDataTable`.

## Usage
```js
const { RecordsTable } = window.Arcade;

h(RecordsTable, {
  rows: [
    { id: 'northwind', name: 'Northwind Logistics — Rotterdam', tags: ['B2B', 'Imports'], last: '2 days ago', strength: 'strong', website: 'northwind.example.com' },
    { id: 'quill', name: 'Quill Studio — Lisbon', tags: ['B2C', 'Seasonal'], last: '3 weeks ago', strength: 'weak' },
  ],
});

// Fill a flex parent instead of using the fixed 438px scroll height:
h('div', { style: { height: 600, display: 'flex', flexDirection: 'column' } }, h(RecordsTable, { fill: true }));
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `rows` | `{ id: string; name: string; tags: string[]; last: string; strength: "strong" \| "weak" \| "veryweak" \| "none"; website?: string }[]` | 60 demo records | Table rows. `strength` maps to Very strong / Weak / Very weak / No communication with a coloured dot. `website` fills Links. |
| `fill` | `boolean` | `false` | Drops the outer border and the max height so the table fills its parent's height. |
| `variant` | `string` | — | Accepted for gallery parity. It has no effect. |

## Notes
- Tag colours come from a fixed map: B2B, B2C, Cafe, Catering, Dairy-free, Gelato, Imports, Local, Seasonal, Sorbet, Vegan and Wholesale. Any other tag falls back to a neutral `--ink-3` tint.
- The columns, the property popover options and the AI column ("Competitors", filled from a fixed list of fictional names) are built in.
- Sorting by "Last interaction" compares the `last` strings alphabetically, not by date.
- The scroll area is focusable and labelled for screen readers. Columns resize by dragging header edges, and rows have checkboxes with a select-all control in the header.
- Popovers render with fixed positioning and close when the table scrolls.
- Reads `--surface`, `--line`, `--hover`, `--accent-tint`, `--accent-ink`, `--green`, `--orange`, `--red` and the ink tokens. Tag chips derive their colours with `color-mix` against theme tokens, so they work in both themes.

Source: beautiful-ui `components/primitives/RecordsTable.tsx`
