# CollectionViews

One collection of records shown as a board, a table, a list, a month calendar or a gallery, with type filter chips and a count shared by every view.

## When to use

- A workspace page where people look at the same records in different ways: tasks by status, everything by date, a scan of titles.
- When moving a record on the board should show up at once in the other views.
- Not for a single fixed view: use `KanbanBoard`, `SortableDataTable`, `EventCalendar` or `TaskRows` on their own. For a filterable index of projects with spotlight cards, use `ProjectLedger`.

## Usage

New cards get unique IDs across parent updates. A column with no compatible record type rejects creation.

```js
const { CollectionViews } = window.Iris

// With no props it shows the demo: a notdocs project's tasks, specs, decisions and meetings.
h(CollectionViews, {
  title: 'Project documents',
  defaultView: 'board',
  records: [
    {
      id: 'add-login',
      title: 'Add login',
      type: 'task',
      status: 'doing',
      owner: 'Katerina Vlachou',
      date: '2026-09-22',
      priority: { label: 'p1', tone: 'orange' },
    },
    { id: 'search', title: 'Search', type: 'spec', status: 'draft', owner: 'Stelios Antoniou', date: '2026-10-14' },
  ],
  stages: [
    { id: 'todo', label: 'Todo' },
    { id: 'doing', label: 'Doing', tone: 'accent', limit: 3 },
    { id: 'review', label: 'Review', tone: 'orange' },
    { id: 'done', label: 'Done', tone: 'green' },
  ],
  types: [
    {
      value: 'task',
      label: 'Task',
      plural: 'Tasks',
      statuses: [
        { id: 'todo', label: 'Todo', stage: 'todo' },
        { id: 'doing', label: 'Doing', tone: 'accent', stage: 'doing' },
        { id: 'review', label: 'Review', tone: 'orange', stage: 'review' },
        { id: 'done', label: 'Done', tone: 'green', stage: 'done' },
      ],
    },
    {
      value: 'spec',
      label: 'Spec',
      plural: 'Specs',
      statuses: [
        { id: 'draft', label: 'Draft', tone: 'accent', stage: 'doing' },
        { id: 'approved', label: 'Approved', tone: 'green', stage: 'done' },
      ],
    },
  ],
  onRecordsChange: (records) => save(records),
})
```

## Props

| Prop              | Type                                                                 | Default                            | Description                                                                                                                                       |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`           | `string`                                                             | `"Project documents"`              | Heading above the views.                                                                                                                          |
| `description`     | `string`                                                             | demo copy                          | One line under the heading.                                                                                                                       |
| `records`         | `{ id, title, type, status?, priority?, owner?, date?, summary? }[]` | demo documents                     | The collection. `type` is a type `value`, `status` one of that type's status `id`s (left out for kinds without statuses), `date` is `YYYY-MM-DD`. |
| `stages`          | `{ id, label, tone?, limit?, locked?, collapsed? }[]`                | todo, doing, blocked, review, done | The board's columns. Each type's statuses name the stage they sit in.                                                                             |
| `types`           | `{ value, label, plural, icon?, statuses? }[]`                       | task, spec, decision, meeting      | The kinds of record: a filter chip each (`plural`), a label with its icon on every record, and the type's own statuses.                           |
| `defaultView`     | `"board" \| "table" \| "list" \| "calendar" \| "gallery"`            | `"board"`                          | The view it opens on.                                                                                                                             |
| `onViewChange`    | `(view) => void`                                                     | —                                  | Called when the person switches view.                                                                                                             |
| `onRecordsChange` | `(records) => void`                                                  | —                                  | Called with every record after a move on the board or a new record from a column's “New”.                                                         |
| `noun`            | `{ one, other }`                                                     | `document`, `documents`            | What the count calls the records: “9 of 15 documents”.                                                                                            |
| `className`       | `string`                                                             | —                                  | Extra classes on the section.                                                                                                                     |

## Notes

- Statuses: each type has its own (`types[].statuses`: `{ id, label, tone?, stage }`), so a spec is a draft and a decision is accepted. The status pill in every view shows the record's own status. The board groups records by stage and adds the status to a card when it says more than the column (a Draft spec under Doing). Moving a card to a stage gives it its type's first status there; a type with no status in that stage refuses the move and the board puts the card back and says so. New cards from “New” take the first type with a status in that column. Types without statuses (meetings in the demo) are not on the board, and a line under it counts them.
- Views: Board is a `KanbanBoard` by stage (drag, Alt with the arrow keys, WIP limits, “New”); Table is a `SortableDataTable`; Calendar is an `EventCalendar` with undated records counted under it; List and Gallery are built in. The views switch with a `SegmentedControl` and the type filter is a multiple `ChipGroup`; no chip selected shows every record.
- Filtering: List rows fold closed and Gallery cards fade and shrink while the rest close up; Board cards fade out of their columns. Records on their way out are `inert`, so neither Tab nor a screen reader reaches them. The count is a polite live region.
- The block keeps its own copy of `records`, so a move on the board shows in the table, list, calendar and gallery. Pass new `records` to replace it.
- Motion: views cross-fade and filtered records leave on springs from the motion tokens; with reduced motion every change is immediate.
- Reads `--page`, `--surface`, `--line`, `--line-soft`, `--accent` and the status tones.
