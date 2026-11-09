# SharedChecklist

A checklist several people share: open items under group headings, finished ones folded into Done, and an add field where `#name` files the item under a group, with a row someone just added lit with their name.

## When to use

- A team's launch list, a house's chores, a trip's packing list: short items several people add and tick off.
- When it matters who added what and that new items from others stand out as they arrive.
- Not for a one-time setup of a new workspace; use `OnboardingChecklist`. Not for agent work in progress; use `TaskRows`. Not for documents someone must upload; use `DocumentChecklist`. Not for items that move through several stages; use `KanbanBoard`.

## Usage

```js
const { SharedChecklist } = window.Iris

h(SharedChecklist, {
  title: 'notdocs launch',
  me: 'katerina',
  people: [
    { id: 'katerina', name: 'Katerina Vlachou' },
    { id: 'stelios', name: 'Stelios Antoniou' },
  ],
  groups: [
    { id: 'specs', label: 'Specs' },
    { id: 'tasks', label: 'Tasks' },
  ],
  items,
  onItemsChange: (next) => save(next),
})
```

## Props

| Prop            | Type                      | Default | Description                                                                                                         |
| --------------- | ------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| `title`         | `string`                  | —       | Required. The list's heading.                                                                                       |
| `people`        | `SharedChecklistPerson[]` | —       | Required. `{ id, name, src? }`; the first four show in the header, everyone's initials or photo beside their items. |
| `groups`        | `SharedChecklistGroup[]`  | —       | Required. `{ id, label, tone? }` in order. `tone` colours the group's mark; defaults to `series-1`–`series-4`.      |
| `items`         | `SharedChecklistItem[]`   | —       | Every item, controlled: `{ id, title, group, by, done?, addedAt? }`.                                                |
| `defaultItems`  | `SharedChecklistItem[]`   | `[]`    | Items on first render, uncontrolled.                                                                                |
| `onItemsChange` | `(items) => void`         | —       | Called with every item after a check, an uncheck or an add.                                                         |
| `me`            | `string`                  | —       | Required. The `id` of the person using the list; new items are signed with it.                                      |
| `height`        | `number`                  | `340`   | Height of the scrolling list in px.                                                                                 |
| `className`     | `string`                  | —       | The card is at most 400px wide.                                                                                     |

`tone` takes `accent`, `green`, `orange`, `red` or `series-1` to `series-4`. An item with an `addedAt` in the last 2 s arrives lit in `accent-tint` with “Name · just now”, so push items from other people with `addedAt: Date.now()`.

## Notes

- A checked item strikes through and stays in place for 0.7 s before it moves to Done, so the check is seen; unchecking brings it back under its group. Counts and the progress pie follow every change, and digits roll.
- Group headings and Done are buttons that fold their rows (`aria-expanded`); Done starts folded. A group with nothing open says “All clear”.
- In the add field, `#` followed by a few letters lists the matching groups; Tab or Enter completes the first. The field is a combobox and the list its listbox. Without a tag, the item goes to the first group. The Add button appears once there is text.
- Rows grow and fold on a smooth spring. Reduced motion skips the pause before Done and shows every change at once.
- Reads `canvas` (tray), `surface` (card), `hover` (row hover), `accent-tint` (new rows), `accent` (progress), `line`, `line-soft`, `line-strong`, `ink`/`ink-2`/`ink-3`, the tone colours, `shadow-card`, `shadow-floating`. Uses `Checkbox`, `Avatar`, `AvatarGroup`, `Button` and `ScrollFade`.
