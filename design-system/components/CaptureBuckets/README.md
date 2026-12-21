# CaptureBuckets

A quick-capture field over columns of notes: type a note, pick its bucket and press Enter, then move or remove each note from its own menu.

## When to use

- Catching loose thoughts fast and sorting them into a few fixed buckets, such as Not started, In motion and Done.
- Small boards where moving a note is a choice from a menu rather than a drag.
- Not for a full task board with drag, limits and card details; use `TaskRows` or a kanban layout. Not for tagging one item; use `TagInput`.

## Usage

```js
const { CaptureBuckets } = window.Iris
const [notes, setNotes] = React.useState([
  { id: 'tax-return', text: 'Sort out the tax return', bucket: 'not-started' },
  { id: 'dentist', text: 'Book the dentist', bucket: 'in-motion' },
])

h(CaptureBuckets, {
  buckets: [
    { id: 'not-started', label: 'Not started', description: 'Caught here, so it can wait' },
    { id: 'in-motion', label: 'In motion', description: 'Started, at your own pace' },
    { id: 'done', label: 'Done', description: 'Finished and kept' },
  ],
  notes: notes,
  onNotesChange: setNotes,
})
```

## Props

| Prop            | Type                            | Default                        | Description                                                                             |
| --------------- | ------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------- |
| `buckets`       | `{ id, label, description? }[]` | Not started · In motion · Done | The columns, in order.                                                                  |
| `notes`         | `{ id, text, bucket }[]`        | —                              | Controlled notes; `bucket` is a bucket `id`. Pair with `onNotesChange`.                 |
| `defaultNotes`  | `{ id, text, bucket }[]`        | Seven sample notes             | Starting notes when uncontrolled.                                                       |
| `onNotesChange` | `(notes) => void`               | —                              | Called with the full list after a note is added, moved or removed.                      |
| `label`         | `string`                        | `"Notes"`                      | The accessible name of the board.                                                       |
| `tooltip`       | `boolean`                       | `false`                        | Shows each note menu's name ("Actions for …") in a tooltip on hover and keyboard focus. |
| `inputLabel`    | `string`                        | `"Note"`                       | The label above the text field.                                                         |
| `bucketLabel`   | `string`                        | `"Bucket"`                     | The label above the bucket choice.                                                      |
| `placeholder`   | `string`                        | `"Write a note"`               | Placeholder of the text field.                                                          |
| `addLabel`      | `string`                        | `"Add"`                        | The add button's label.                                                                 |
| `emptyText`     | `string`                        | `"No notes here"`              | Shown in a column with no notes.                                                        |
| `className`     | `string`                        | —                              | Extra classes on the board.                                                             |

## Notes

- Keyboard: Enter in the field adds the note, except while an input method is composing. Each note has a menu (Iris `DropdownMenu`, icon-only trigger named "Actions for …") with "Move to …" for every other bucket and Remove. After a move, focus lands on the note's menu button in its new column; after a remove, it returns to the field. Each change is announced in a polite live region, and each column heading carries its count for screen readers.
- Motion: a new note drops into its column, a moved note travels to its new column (a shared layout animation), and neighbours close up on a spring. Reduced motion keeps every change instant. Notes present on first render never animate.
- New note ids are generated in the add handler, never during render; give default notes fixed ids.
- Columns sit side by side from 560px of the board's own width and stack below it.
