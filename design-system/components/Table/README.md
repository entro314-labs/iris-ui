# Table

A semantic table built from parts, with an optional rounded tray, column borders, two densities, a sticky head, sortable headings, and highlighted, selected or clickable rows.

## When to use

- Any table whose rows and cells you lay out yourself: a list of cells with their state, a price list, a settings matrix, cells that span columns.
- Records that open on a click (`TableRow` `onClick`) or a row to point at (`highlighted`).
- Not when rows come from data and need built-in sorting, selection and a phone layout; use `SortableDataTable`. For an editable spreadsheet-like grid, use `RecordsTable`.

## Usage

```js
const { Table, TableHead, TableBody, TableRow, TableHeading, TableCell } = window.Iris

h(
  Table,
  { framed: true, caption: 'Cells', captionHidden: true },
  h(
    TableHead,
    null,
    h(
      TableRow,
      null,
      h(TableHeading, null, 'Cell'),
      h(TableHeading, { numeric: true, sort: 'descending', onSort: toggle }, 'Storage'),
    ),
  ),
  h(
    TableBody,
    null,
    cells.map((cell) =>
      h(
        TableRow,
        { key: cell.name, onClick: () => open(cell) },
        h(TableCell, null, cell.name),
        h(TableCell, { numeric: true }, cell.storage),
      ),
    ),
  ),
)
```

## Props

**Table**

| Prop                 | Type                     | Default     | Description                                                                                                     |
| -------------------- | ------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| `framed`             | `boolean`                | `false`     | A rounded tray: the head on the tray, the rows on a card inside it.                                             |
| `columnBorders`      | `boolean`                | `false`     | Hairlines between columns too.                                                                                  |
| `density`            | `"compact" \| "default"` | `"default"` | 36px or 44px rows.                                                                                              |
| `stickyHead`         | `boolean`                | `false`     | Head row stays in view; give the container a height with `containerClassName`.                                  |
| `caption`            | `ReactNode`              | –           | The table's caption; `captionHidden` keeps it for screen readers only.                                          |
| `containerClassName` | `string`                 | –           | Classes for the scroll container, which scrolls sideways when columns overflow and is a tab stop while it does. |

**TableRow**: `highlighted` tints it, `selected` gives an accent tint and `aria-selected`, `onClick` makes the row a target that takes focus and runs on Enter or Space.

**TableHeading / TableCell**

| Prop                | Type                                    | Default   | Description                                                                                                               |
| ------------------- | --------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------- |
| `align`             | `"start" \| "center" \| "end"`          | `"start"` | Text alignment.                                                                                                           |
| `numeric`           | `boolean`                               | `false`   | Right-aligned tabular figures, for amounts and counts.                                                                    |
| `width`             | `"auto" \| number`                      | –         | `"auto"` shrinks the column to its content on one line; a number is a width in px.                                        |
| `colSpan / rowSpan` | `number`                                | –         | Native spans.                                                                                                             |
| `sort` (heading)    | `"ascending" \| "descending" \| "none"` | –         | Turns the heading into a sort button with an arrow and sets `aria-sort`.                                                  |
| `onSort` (heading)  | `() => void`                            | –         | Called on press; you choose the next direction and sort the rows.                                                         |
| `aside` (heading)   | `ReactNode`                             | –         | Content after the heading's label or sort button, inside the cell and outside the button, such as a column resize handle. |
| `scope` (heading)   | `"col" \| "row"`                        | `"col"`   | `"row"` for a heading cell at the start of a body row.                                                                    |

`TableHead`, `TableBody` and `TableFoot` are the native sections; head cells sit on `inset` (the brand book's table-header well), the foot is set off by a line above it.

## Notes

- Native `table` semantics throughout. A clickable row is focusable; presses on links, buttons and inputs inside it stay with those controls.
- Only colours transition (row hover, sort arrow), and not under reduced motion.
