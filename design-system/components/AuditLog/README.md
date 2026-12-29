# AuditLog

An audit log to read: entries newest first with their time to the second, event, actor, subject and source address, filtered by event and dates, searched, paged back, expanded and exported. The block reads the log through one handler, a page at a time.

## When to use

- The audit or security log page of an admin area, an organization's settings or an account.
- For records an auditor scans across rows, comparing times, actors and addresses. Entries sit in a table: each column lines up down the page, which a feed cannot do.
- Not for a product's activity feed that people read rather than audit: use `Timeline`.

## Usage

```js
const { AuditLog } = window.Iris

h(AuditLog, {
  onLoad: (query) => api.auditLog(query), // { type?, search?, from?, to?, cursor? } → { entries, nextCursor }
  eventTypes: [
    { value: 'session.created', label: 'Signed in' },
    { value: 'user.password_changed', label: 'Password changed' },
  ],
  timeZone: 'Europe/Athens', // UTC by default
})
```

An entry is `{ id, occurredAt, type, actor?: 'self' | 'other' | null, actorId?, actorName?, impersonatorId?, agentId?, user?: { id, name? }, organization?: { id, name? }, ipAddress?, userAgent?, payload?, truncated? }`. Leave out what the reader may not see: an absent field is drawn as absent, never as an empty value.

## Props

| Prop             | Type                                           | Description                                                                                                                                                                    |
| ---------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `onLoad`         | `(query) => Promise<{ entries, nextCursor? }>` | Reads a page, newest first. Called on mount, again from the top when the event or the dates change, and with `cursor` for "Load earlier entries". Throw an `Error` to show it. |
| `initialPage`    | `{ entries, nextCursor? }`                     | The first page without a filter, when it is already read (by a route's loader, on the server). It is shown at once; `onLoad` is asked only for what comes after.               |
| `searchOnServer` | `boolean` (`false`)                            | Send the search to `onLoad` as `query.search`, once typing rests for 250 ms, and read again from the top. Without it the search looks through the entries loaded.              |
| `summary`        | `ReactNode`                                    | Shown above the filters: the log in numbers (a row of `MetricCard`), or a note about it.                                                                                       |
| `eventTypes`     | `{ value, label }[]`                           | The kinds of event and how each reads. Shows the event filter; a type not listed is shown as it is, in the code face.                                                          |
| `timeZone`       | `string` (`"UTC"`)                             | The IANA zone every time is shown in, named in the time column's heading. The date filter counts whole days in it.                                                             |
| `locale`         | `string` (`"en-GB"`)                           | How dates are written.                                                                                                                                                         |
| `exportFormats`  | `("csv" \| "json")[]` (both)                   | Save the entries shown (after the search) as a file, in the browser. An empty list hides the buttons.                                                                          |
| `fileName`       | `string` (`"audit-log"`)                       | The saved file's name, before the date and extension.                                                                                                                          |
| `onExport`       | `(format, query) => Promise<void>`             | Take the log away yourself, for a file the server writes. The export buttons call it with the filter in force and save nothing in the browser. Throw an `Error` to show it.    |
| `labels`         | `Partial<AuditLogLabels>`                      | Every word the block draws or announces.                                                                                                                                       |

## Notes

- Time, actor and source address stay visible without opening a row. From 720px wide the table has a column each for time, event, actor, subject and source (address over user agent). Narrower, two columns carry the same: the time over the event, and the actor over the address.
- The search runs in the browser over the entries loaded, and says so under the field; "Load earlier entries" widens it. The event and date filters go to `onLoad`. With `searchOnServer` the search goes to `onLoad` too, the line under the field is left out, and "Load earlier entries" carries the search with its `cursor`.
- With `onExport` the buttons stay on while the log is empty or still loading, since the file is the server's: the pressed one shows its progress and the other waits. A failure shows its message under the buttons.
- `initialPage` is read once, when the block mounts: a page given later is not shown. Going back to no filter reads the log again through `onLoad`, so the first page is not shown stale. Give the block a new `key` to start it over with another page.
- `actor` left out means the log does not record who acted: the cell shows the actor's name or id when there is one, and a dash otherwise. `null` means nobody was signed in.
- An address, an actor's identity or a payload the entry does not have reads as a dash, announced as "None", in `ink-2`. Details list only the fields an entry has.
- A row's details open from its own button (`aria-expanded`, named after the event and time): the full time in ISO 8601, ids, the user agent, and the payload as a list of keys and values with Copy as JSON. `truncated` adds a line saying the server shortened the payload.
- A CSV cell that a spreadsheet would run as a formula (text starting with `=`, `+`, `-` or `@`, as a user agent or a reason can) starts with an apostrophe, so it opens as text.
- An answer that arrives after a newer filter was chosen is dropped. A failed first page shows its message with Try again; a failed later page keeps the entries and shows its message under the button.
