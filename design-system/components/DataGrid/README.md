# DataGrid

A spreadsheet-like grid for long lists: only the rows in view render, leading columns pin while the rest scroll sideways, columns sort and resize, and editable cells take typing in place, with the arrow keys moving between cells.

## When to use

- Hundreds or thousands of records people scan, sort and correct in place: sessions, listings, line items, imports.
- When the first column names the row and must stay visible while the rest scrolls sideways.
- Not for a short table with animated sorting, row selection and a phone layout; use `SortableDataTable`. Not for a few labelled values; use `Table`.

## Usage

```js
const { DataGrid } = window.Iris

h(DataGrid, {
  label: 'OpsisID sessions',
  rows: sessions,
  rowKey: 'id',
  columns: [
    { key: 'id', label: 'Session', width: 120, pinned: true },
    { key: 'purpose', label: 'Purpose', width: 190 },
    { key: 'level', label: 'Level', numeric: true },
    { key: 'note', label: 'Note', width: 260, editable: true },
  ],
  onCellChange: (rowKey, columnKey, value) => update(rowKey, columnKey, value),
})
```

## Props

| Prop           | Type                                 | Default | Description                                                                     |
| -------------- | ------------------------------------ | ------- | ------------------------------------------------------------------------------- |
| `rows`         | `T[]`                                | –       | The records.                                                                    |
| `columns`      | `DataGridColumn<T>[]`                | –       | See below.                                                                      |
| `rowKey`       | `keyof T \| (row) => string`         | –       | A stable key per row.                                                           |
| `label`        | `string`                             | –       | Names the grid for screen readers.                                              |
| `rowHeight`    | `number`                             | `36`    | Every row's height in px; rows are virtualized, so they share one.              |
| `height`       | `number`                             | `420`   | Height of the scrolling area in px, header included.                            |
| `defaultSort`  | `{ key, direction }`                 | –       | Sort on first render.                                                           |
| `onSortChange` | `(sort) => void`                     | –       | Called when a header is chosen.                                                 |
| `onCellChange` | `(rowKey, columnKey, value) => void` | –       | Called when an edit is kept; numbers for numeric columns. Rows stay controlled. |
| `overscan`     | `number`                             | `6`     | Rows rendered beyond each edge of the view.                                     |

**Columns**: `key`, `label`, `hint` (a short mono note after the label, such as a type), `width` (px, 160 by default), `minWidth` (72), `pinned` (pinned columns come first), `sortable` (true), `numeric`, `editable`, `render(row)`.

## Notes

- Virtualization: only the rows in view, plus `overscan` on each side and the active row, are in the DOM, so a grid of 1,284 rows renders about twenty. The grid keeps `aria-rowcount` and each row its `aria-rowindex`, so screen readers still hear the full size.
- Keyboard: one cell is the tab stop. Arrows move between cells, Home and End to the row's ends, Ctrl or ⌘ with them to the grid's corners, Page Up and Down by a screen. On an editable cell, Enter, F2 or a double click opens the editor and typing replaces the value; Enter keeps, Tab keeps and moves on, Escape drops. Leaving the editor keeps the edit.
- The active cell shows an inset accent ring, so it never spills over its neighbours. Pinned columns sit on `surface` with a hairline after the last one.
- Columns resize with the same handle as `SortableDataTable`: drag, or focus it and press ← → for 16px.
- Static: rows do not animate when sorting; at this length, motion would hide where a row went.
