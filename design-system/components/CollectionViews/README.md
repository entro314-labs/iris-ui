# CollectionViews

One collection of records shown as a board, a table, a list, a month calendar or a gallery, with type filter chips and a count shared by every view.

## When to use

- A workspace page where people look at the same records in different ways: tasks by status, everything by date, a scan of titles.
- When moving a record on the board should show up at once in the other views.
- Not for a single fixed view: use `KanbanBoard`, `SortableDataTable`, `EventCalendar` or `TaskRows` on their own. For a filterable index of projects with spotlight cards, use `ProjectLedger`.

## Usage

```js
const { CollectionViews } = window.Iris;

// With no props it shows the demo: a notdocs project's tasks, specs, decisions and meetings.
h(CollectionViews, {
  title: "Project documents",
  defaultView: "board",
  records: [
    {
      id: "add-login",
      title: "Add login",
      type: "task",
      status: "doing",
      owner: "Katerina Vlachou",
      date: "2026-09-22",
      priority: { label: "p1", tone: "orange" },
    },
    { id: "search", title: "Search", type: "spec", status: "review", owner: "Stelios Antoniou", date: "2026-10-14" },
  ],
  statuses: [
    { id: "todo", label: "Todo" },
    { id: "doing", label: "Doing", tone: "accent", limit: 3 },
    { id: "review", label: "Review", tone: "orange" },
    { id: "done", label: "Done", tone: "green" },
  ],
  types: [
    { value: "task", label: "Task", plural: "Tasks" },
    { value: "spec", label: "Spec", plural: "Specs" },
  ],
  onRecordsChange: (records) => save(records),
});
```

## Props

| Prop              | Type                                                                | Default                            | Description                                                                                   |
| ----------------- | ------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------- |
| `title`           | `string`                                                            | `"Project documents"`              | Heading above the views.                                                                      |
| `description`     | `string`                                                            | demo copy                          | One line under the heading.                                                                   |
| `records`         | `{ id, title, type, status, priority?, owner?, date?, summary? }[]` | demo documents                     | The collection. `status` is a status `id`, `type` a type `value`, `date` is `YYYY-MM-DD`.     |
| `statuses`        | `{ id, label, tone?, limit?, locked?, collapsed? }[]`               | todo, doing, blocked, review, done | The board's columns, and the status pill in every other view.                                 |
| `types`           | `{ value, label, plural, icon? }[]`                                 | task, spec, decision, meeting      | The kinds of record: a filter chip each (`plural`) and a label with its icon on every record. |
| `defaultView`     | `"board" \| "table" \| "list" \| "calendar" \| "gallery"`           | `"board"`                          | The view it opens on.                                                                         |
| `onViewChange`    | `(view) => void`                                                    | —                                  | Called when the person switches view.                                                         |
| `onRecordsChange` | `(records) => void`                                                 | —                                  | Called with every record after a move on the board or a new record from a column's “New”.     |
| `noun`            | `{ one, other }`                                                    | `document`, `documents`            | What the count calls the records: “9 of 15 documents”.                                        |
| `className`       | `string`                                                            | —                                  | Extra classes on the section.                                                                 |

## Notes

- Views: Board is a `KanbanBoard` by status (drag, Alt with the arrow keys, WIP limits, “New”); Table is a `SortableDataTable`; Calendar is an `EventCalendar` with undated records counted under it; List and Gallery are built in. The views switch with a `SegmentedControl` and the type filter is a multiple `ChipGroup`; no chip selected shows every record.
- Filtering: List rows fold closed and Gallery cards fade and shrink while the rest close up; Board cards fade out of their columns. Records on their way out are `inert`, so neither Tab nor a screen reader reaches them. The count is a polite live region.
- The block keeps its own copy of `records`, so a move on the board shows in the table, list, calendar and gallery. Pass new `records` to replace it.
- Motion: views cross-fade and filtered records leave on springs from the motion tokens; with reduced motion every change is immediate.
- Reads `--page`, `--surface`, `--line`, `--line-soft`, `--accent` and the status tones.
