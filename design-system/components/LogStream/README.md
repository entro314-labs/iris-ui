# LogStream

A live log tail that renders only the lines in view, follows new lines at the bottom and holds still when you scroll up, with level filters, text or regex search, and a request id that picks out its lines.

## When to use

- A service's or a database's live logs: request lines, slow queries, errors, background jobs.
- Debugging one request across many lines, by its request id.
- Not for an audit history people read as events; use `Timeline` or `VersionHistory`. Not for a single command's output; use `Terminal`.

## Usage

```js
const { LogStream } = window.Iris

h(LogStream, {
  label: 'shop logs',
  height: 360,
  lines: [
    { id: 'l1', time: Date.now(), level: 'info', message: 'GET /api/cart 200 in 14 ms', requestId: 'req_1027' },
    { id: 'l2', time: Date.now(), level: 'warn', message: 'slow query 912 ms', requestId: 'req_1027' },
  ],
})
```

## Props

| Prop               | Type         | Default  | Description                                                                  |
| ------------------ | ------------ | -------- | ---------------------------------------------------------------------------- |
| `lines`            | `LogLine[]`  | –        | Oldest first: `{ id, time, level, message, requestId? }`. Append to the end. |
| `label`            | `string`     | –        | Names the log for screen readers.                                            |
| `height`           | `number`     | `360`    | Height of the scrolling area in px.                                          |
| `rowHeight`        | `number`     | `24`     | Height of a line in px; lines are virtualized.                               |
| `defaultLevels`    | `LogLevel[]` | all four | Levels shown on first render: `debug`, `info`, `warn`, `error`.              |
| `defaultRequestId` | `string`     | –        | A request picked out on first render.                                        |

## Notes

- Following: while the view is at the bottom, each new line keeps it there before paint. Scrolling up pauses, and a pill counts the lines that arrived meanwhile; choosing it, scrolling back down or Follow resumes. Pause stops following without scrolling. Pause/Follow and the pill are secondary `Button`s.
- Only the lines in view and a few beyond are in the DOM, using the same windowing as `DataGrid`, so a tail of tens of thousands stays smooth.
- Levels are words in their colour: warn in orange, error in red, so the state never rests on colour alone. Each level toggle shows its count and uses the pressed tint.
- Search matches the message and the request id, as plain text or, with the regex toggle, as a regular expression; matches are marked. An invalid expression says so instead of failing.
- Choosing a request id picks out its lines and dims the rest, with a bar naming the request and its line count.
- The log is a focusable `role="log"` region with `aria-live` off, so a busy tail never floods a screen reader.
