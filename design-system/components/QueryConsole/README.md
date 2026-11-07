# QueryConsole

A SQL console: an editor with line numbers and highlighting, run from the keyboard, the result in a grid with column types, row count and timing, CSV export, and failed queries marked on their line.

## When to use

- A database product's query page, or a developer tool's data tab.
- Saved queries and reports that people tweak and run again.
- Not for showing a query without running it; use `CodeBlock` with `language: 'sql'`. Not for browsing a table; use `DataGrid`.

## Usage

```js
const { QueryConsole } = window.Iris

h(QueryConsole, {
  label: 'Query for shop',
  defaultQuery: 'SELECT status, count(*) FROM orders GROUP BY status;',
  onRun: async (sql) => {
    const response = await fetch('/api/query', { method: 'POST', body: sql })
    if (!response.ok) throw await response.json() // { message, line? }
    return response.json() // { columns: [{ name, type }], rows, durationMs }
  },
})
```

## Props

| Prop            | Type                            | Default          | Description                                                        |
| --------------- | ------------------------------- | ---------------- | ------------------------------------------------------------------ |
| `onRun`         | `(sql) => Promise<QueryResult>` | –                | Runs the query; reject with `{ message, line? }` to show an error. |
| `defaultQuery`  | `string`                        | `""`             | The editor's text on first render.                                 |
| `defaultResult` | `QueryResult`                   | –                | A result shown before the first run.                               |
| `label`         | `string`                        | `"Query"`        | Names the editor.                                                  |
| `resultHeight`  | `number`                        | `280`            | Height of the result grid in px.                                   |
| `exportName`    | `string`                        | `"query-result"` | Base name of the CSV file.                                         |

`QueryResult` is `{ columns: [{ name, type }], rows, durationMs }`.

## Notes

- The editor is a plain textarea over a highlighted copy, so typing, selection and undo stay native; it uses `CodeBlock`'s highlighter with SQL keywords and `--` comments. Tab indents two spaces; Shift+Tab still leaves the editor.
- ⌘ or Ctrl and Enter runs. While it runs the button shows a spinner; the status reads the row count and the time, or the error.
- A failed query keeps the last result and marks its line in red, in the gutter and across the line, with the line number in the message, so the mark never rests on colour alone.
- The result is a `DataGrid` (virtualized, sortable, resizable) with each column's database type after its name; numeric types are right-aligned. Export CSV downloads the result as it stands.
