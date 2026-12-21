# KanbanBoard

Columns of cards that people move by pointer drag or with Alt and the arrow keys, with WIP limits, locked and collapsed columns, and a new card at each column's foot.

## When to use

- Work that moves through a few known stages: tasks by status, a review queue, an editorial pipeline.
- When people change a card's stage often and want to see every stage at once.
- Not for reordering one flat list; use `ReorderableList`. Not for comparing records field by field; use `SortableDataTable` or `RecordsTable`. To show one dataset as a board, table, list, calendar or gallery, use the `CollectionViews` block.

## Usage

A pending move blocks another move of the same card. Passing a new `items` array replaces pending positions and ignores late rejections for the old list.

```js
const { KanbanBoard } = window.Iris

function Tasks() {
  const [items, setItems] = React.useState([
    {
      id: 't1',
      column: 'doing',
      title: 'Add login',
      badges: [{ label: 'p1', tone: 'orange' }],
      assignee: 'Katerina Vlachou',
    },
    { id: 't2', column: 'review', title: 'Move pricing page to EUR', assignee: 'Nefeli Kontou' },
  ])
  return h(KanbanBoard, {
    label: 'notdocs tasks',
    columns: [
      { id: 'todo', label: 'Todo' },
      { id: 'doing', label: 'Doing', tone: 'accent', limit: 3 },
      { id: 'review', label: 'Review', tone: 'orange' },
      { id: 'done', label: 'Done', tone: 'green', locked: true, collapsed: true },
    ],
    items,
    onMove: (move) => {
      setItems(move.items)
      return save(move.item) // a promise marks the card busy; a rejection puts it back
    },
    onCreate: (column, title) => setItems((list) => [...list, { id: crypto.randomUUID(), column, title }]),
  })
}
```

## Props

| Prop          | Type                                                               | Default   | Description                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`     | `{ id, label, tone?, limit?, locked?, collapsed? }[]`              | required  | The columns in order. `limit` is the WIP limit, `locked` refuses moves in, `collapsed` starts the column as a strip.                                                 |
| `items`       | `{ id, column, title, description?, badges?, assignee? }[]`        | required  | The cards, in order within each column. Extra fields are kept and passed back. A new array replaces what the board shows.                                            |
| `renderCard`  | `(item) => ReactNode`                                              | —         | Draws a card's content in place of the default title, description, badges and initials. Keep it free of links and buttons.                                           |
| `onMove`      | `(move: { item, from, to, index, items }) => void \| Promise`      | —         | Called after a card moves; `items` is the whole new order. A returned promise marks the card busy until it settles; a rejection moves it back.                       |
| `onCreate`    | `(column, title) => void \| Promise`                               | —         | Adds “New” at the foot of every unlocked column. Add the card to `items` to show it.                                                                                 |
| `cardActions` | `(item) => { label, onSelect?, icon?, destructive?, disabled? }[]` | —         | Gives every card a menu: “Move to …” for each other column that takes cards, then these actions. Return `[]` for the moves alone.                                    |
| `onOpen`      | `(item) => void`                                                   | —         | Called when a card is clicked, tapped or opened with Enter, for boards whose cards lead somewhere. A drag is not a click, and neither is a click in the card's menu. |
| `maxOpen`     | `number`                                                           | —         | The most columns open at once. Opening one more folds the one that has been open longest. It may change with the screen; the first column folds last.                |
| `label`       | `string`                                                           | `"Board"` | The board's accessible name.                                                                                                                                         |
| `tooltip`     | `boolean`                                                          | `false`   | Shows each card menu's name ("Actions for …") in a tooltip on hover and keyboard focus.                                                                              |
| `className`   | `string`                                                           | —         | Extra classes on the board.                                                                                                                                          |

## Notes

- Keyboard: every card is a tab stop. Alt (Option on a Mac) with ← or → moves it to the neighbouring column, with ↑ or ↓ along its own column; the card keeps focus and announces `aria-keyshortcuts`. A polite live region says what happened, such as “Moved Add login to Review.” or “Done is locked. Add login stays in Review.”
- Pointer: a press that travels 4px lifts a copy of the card, leaves a dashed slot, highlights the column under the pointer and draws a line where the card would land. Escape cancels. On touch, only the grip at the card's top right starts a drag, so columns still scroll.
- Guard: locked and collapsed columns refuse cards, by pointer and keyboard, and the live region says why.
- WIP: with a `limit`, the header shows `4/3`; past it the count turns orange and gains a warning glyph, and the screen reader hears “over the limit”. The move is allowed.
- Quick actions: with `cardActions`, a menu button sits at the card's top right, shown on hover and focus and always on touch, where the grip moves beside it; Tab reaches it after the card. A busy card hides its menu until the save settles. Its moves go to the end of the chosen column and keep focus on the card.
- Folded columns: a card can be dropped on a folded column, or sent there from its menu; it is filed at the end and only a locked column refuses it. From the keyboard a card still stops at a folded column, since it would vanish from under the focus.
- Narrow screens: below the `sm` breakpoint an open column takes most of the width and the next one peeks in. Long words in a title or description break, and badges wrap as whole pills.
- Busy: while the promise from `onMove` is out, the card has `aria-busy` and a small spinner.
- Motion: cards glide to their new place and the column they left closes the gap; a card that leaves the board fades out and is `inert` while it does. With reduced motion every move is immediate and the drag copy does not tilt.
- Reads `--surface`, `--inset`, `--line`, `--line-soft`, `--accent`, `--orange` and the tone colours.
