# DataGrid

A spreadsheet-like grid for long lists: only the rows in view render, leading columns pin while the rest scroll sideways, columns sort and resize, and editable cells take typing in place, with the arrow keys moving between cells.

## When to use

- Hundreds or thousands of records people scan, sort and correct in place: sessions, listings, line items, imports.
- When the first column names the row and must stay visible while the rest scrolls sideways.
- Rows that live on a server: pass the order you fetched (`sort`), load the next page as the end nears (`onEndReached`), let the grid take the page's height (`fill`), and keep an active row for a preview beside it.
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

// Server mode: the rows arrive sorted, the grid fills its cell, and rows can be looked at and chosen.
h(DataGrid, {
  label: 'Sessions to review',
  rows: page.rows,
  rowKey: 'id',
  columns,
  fill: true,
  sort, // { key, direction } or null; the grid never re-sorts
  onSortChange: (next) => refetch({ sort: next }),
  onSortClear: () => refetch({ sort: null }), // a third choice of the same header
  onEndReached: () => fetchNextPage(),
  busy: isRefetching,
  scrollResetKey: queryKey,
  activeRowKey,
  onActiveRowChange: (key) => setActiveRowKey(key),
  onRowActivate: (row) => open(row.id),
  selectedKeys,
  onSelectionChange: setSelectedKeys,
  letterKeys: true,
})
```

## Props

| Prop                                    | Type                                    | Default   | Description                                                                                                                                                                                                              |
| --------------------------------------- | --------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `rows`                                  | `T[]`                                   | –         | The records.                                                                                                                                                                                                             |
| `columns`                               | `DataGridColumn<T>[]`                   | –         | See below.                                                                                                                                                                                                               |
| `rowKey`                                | `keyof T \| (row) => string`            | –         | A stable key per row.                                                                                                                                                                                                    |
| `label`                                 | `string`                                | –         | Names the grid for screen readers.                                                                                                                                                                                       |
| `rowHeight`                             | `number`                                | `36`      | Every row's height in px; rows are virtualized, so they share one.                                                                                                                                                       |
| `height`                                | `number`                                | `420`     | Height of the scrolling area in px, header included.                                                                                                                                                                     |
| `fill`                                  | `boolean`                               | `false`   | Takes its container's height (measured, and followed as it changes) instead of `height`; the container needs a height of its own.                                                                                        |
| `defaultSort`                           | `{ key, direction }`                    | –         | Sort on first render (the grid sorts the rows itself).                                                                                                                                                                   |
| `sort`                                  | `{ key, direction } \| null`            | –         | Controlled order of rows sorted elsewhere. When set, even to `null`, the grid never re-sorts: it shows the arrow, and a header asks for ascending, then descending.                                                      |
| `onSortChange`                          | `(sort) => void`                        | –         | Called when a header is chosen, always with `{ key, direction }`.                                                                                                                                                        |
| `onSortClear`                           | `() => void`                            | –         | With `sort`, a third choice of the same header asks for no order. Without it the header goes back to ascending.                                                                                                          |
| `onCellChange`                          | `(rowKey, columnKey, value) => void`    | –         | Called when an edit is kept; numbers for numeric columns. Rows stay controlled.                                                                                                                                          |
| `overscan`                              | `number`                                | `6`       | Rows rendered beyond each edge of the view.                                                                                                                                                                              |
| `onEndReached` / `endReachedThreshold`  | `() => void` / `number`                 | – / `600` | Called once per row count when the scroll comes within the threshold (px) of the last row, and after rows arrive if the view is still short of them.                                                                     |
| `activeRowKey` / `onActiveRowChange`    | `string \| null` / `(key, row) => void` | –         | The row being looked at: tinted, with an accent bar on its leading edge, and the tab stop. Focus, clicks and the arrow keys report a new one.                                                                            |
| `onRowActivate`                         | `(row) => void`                         | –         | Enter on a cell that is not editable.                                                                                                                                                                                    |
| `onRowPreview`                          | `(row) => void`                         | –         | Space on a cell that is not editable.                                                                                                                                                                                    |
| `onRowClick`                            | `(row) => void`                         | –         | A click on a row outside any link, button or checkbox in it.                                                                                                                                                             |
| `selectedKeys` / `onSelectionChange`    | `string[]` / `(keys) => void`           | –         | With `onSelectionChange`, a pinned checkbox column leads: a box flips its row, Shift and a box selects the range from the last one changed, the header box selects or clears all, Space in the box column flips the row. |
| `letterKeys`                            | `boolean`                               | `false`   | On cells that do not take typing, `j` / `k` move down / up and `x` flips the row's box. Off by default; an editable cell always keeps its letters for the editor.                                                        |
| `columnWidths` / `onColumnWidthsChange` | `Record<string, number>` / callback     | –         | Controlled widths by column key, to remember a resize.                                                                                                                                                                   |
| `footer`                                | `ReactNode`                             | –         | Drawn after the last row inside the scrolling area, as wide as the view (it stays put while columns scroll sideways).                                                                                                    |
| `empty`                                 | `ReactNode`                             | –         | Drawn in place of the rows when there are none (else `labels.empty`).                                                                                                                                                    |
| `busy`                                  | `boolean`                               | `false`   | The rows shown are being replaced: they dim and the grid sets `aria-busy`.                                                                                                                                               |
| `scrollResetKey`                        | `string`                                | –         | Scrolls back to the first row when it changes, for a new result set.                                                                                                                                                     |
| `labels`                                | `Partial<DataGridLabels>`               | English   | `empty` ("No rows to show."), `selectAll`, `selectRow`, `resize(column)` ("Resize {column}").                                                                                                                            |

**Columns**: `key`, `label`, `hint` (a short mono note after the label, such as a type), `width` (px, 160 by default), `minWidth` (72), `pinned` (pinned columns come first), `grow` (takes the width the others leave free, `width` as its least; not with `pinned`), `sortable` (true), `numeric`, `editable`, `render(row)`, `stretch` (the content is as wide as the cell, for a renderer that measures its room such as `MiddleTruncation`; by default it is as wide as it needs).

`T` is any object type (an interface works); values are read by column `key`.

## Notes

- Virtualization: only the rows in view, plus `overscan` on each side and the active row, are in the DOM, so a grid of 1,284 rows renders about twenty. The grid keeps `aria-rowcount` and each row its `aria-rowindex`, so screen readers still hear the full size.
- Keyboard: one cell is the tab stop. Arrows move between cells, Home and End to the row's ends, Ctrl or ⌘ with them to the grid's corners, Page Up and Down by a screen. On an editable cell, Enter, F2 or a double click opens the editor and typing replaces the value; Enter keeps, Tab keeps and moves on, Escape drops. Leaving the editor keeps the edit.
- The active cell shows an inset accent ring, so it never spills over its neighbours. Pinned columns sit on `surface` with a hairline after the last one.
- Columns resize with the same handle as `SortableDataTable`: drag, or focus it and press ← → for 16px.
- Static: rows do not animate when sorting; at this length, motion would hide where a row went.
- Server mode keys: with `onRowActivate` Enter opens the row and with `onRowPreview` Space peeks at it, unless the cell is editable (then they edit as usual) or the key lands on a link or button inside the cell. Letter keys are opt-in (`letterKeys`) so a plain grid never moves on a typed letter, and they yield to editable cells, where typing starts an edit.
- The active row is clamped to the rows, so a cell stays the tab stop when a new result set is shorter. Without `activeRowKey` no row is tinted; the focus ring alone shows where you are.
