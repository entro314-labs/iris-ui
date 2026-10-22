# SortableDataTable

A data table with click-to-sort columns, right-aligned numeric columns, optional row selection and rows that glide to their new order.

## When to use
- Comparing structured records side by side: projects, invoices, users.
- When people need to reorder by a column or select several rows for a bulk action.
- Use **FilterToolbar** above it for filters, **Pagination** below it for long sets, and **Timeline** when order is chronological and not user-sortable.

## Usage
```js
const { SortableDataTable, Badge } = window.Arcade;

h(SortableDataTable, {
  caption: "Projects this month",
  rows,                       // [{ id, name, owner, status, runs }]
  rowKey: "id",
  defaultSort: { key: "runs", direction: "desc" },
  selectable: true,
  itemName: { one: "project", other: "projects" },
  columns: [
    { key: "name", label: "Project", sortable: true },
    { key: "status", label: "Status", render: v => h(Badge, { size: "sm" }, v) },
    { key: "runs", label: "Runs", sortable: true, numeric: true }
  ]
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `rows` | `T[]` | — (required) | Records (plain objects). |
| `columns` | `DataColumn<T>[]` | — (required) | `{ key; label; sortable?; numeric?; width?; render?(value, row) }`. `numeric` right-aligns with tabular numerals (auto-detected when every value is a number). |
| `rowKey` | `keyof T \| (row) => string` | — (required) | Stable key per row. |
| `caption` | `string` | `"Data table"` | Accessible table caption (visually hidden). |
| `emptyMessage` | `string` | `"No rows to show"` | Shown when `rows` is empty. |
| `defaultSort` / `onSortChange` | `{ key; direction: "asc" \| "desc" }` / `(sort) => void` | — | Initial sort and change callback. Clicking a header toggles asc/desc. |
| `selectable` | `boolean` | `false` | Adds a checkbox column, row-click selection and a count line with "Clear selection". |
| `selectedKeys` / `defaultSelectedKeys` / `onSelectionChange` | `string[]` / `string[]` / `(keys) => void` | — | Controlled or uncontrolled selection. |
| `itemName` | `{ one: string; other: string }` | `{ one: "row", other: "rows" }` | Noun for the count line. |

## Notes
- Headers are buttons with `aria-sort`; the new sort is announced. Arrow keys move between header controls and row checkboxes, Shift-click selects a range, Escape clears the selection.
- Columns are measured once and held, so sorting never reflows widths; set `width` to fix a column.
- Rows animate to their new position on sort; instant under reduced motion.

Source: arc-library `registry/components/sortable-data-table`
