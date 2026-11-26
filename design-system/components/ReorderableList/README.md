# ReorderableList

A vertical list people reorder by dragging a handle or with the arrow keys, with rows that lift, glide and renumber as they move.

## When to use

- Ordering a short list where order is the point: milestones, priorities, pipeline stages.
- When each row has a title and an optional detail: one line each by default, or as many as they need with `wrap`, for a row that carries a sentence of reasoning.
- Use **CardStack** for one-at-a-time triage, and **SortableDataTable** when order should come from a column rather than from hand placement.

## Usage

```js
const { ReorderableList } = window.Iris

const [items, setItems] = useState([
  { id: 'legal', title: 'Legal pages', detail: 'Reached' },
  { id: 'pricing', title: 'Pricing page', detail: 'In progress, due 4 Nov 2026' },
  { id: 'notes', title: 'Launch notes' },
])
h(ReorderableList, { items, onReorder: setItems, label: 'Public launch milestones' })
```

## Props

| Prop        | Type                                               | Default           | Description                                                                                                               |
| ----------- | -------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `items`     | `{ id: string; title: string; detail?: string }[]` | — (required)      | Rows in their current order. Always controlled. A row may carry more fields; they come back untouched.                    |
| `onReorder` | `(items) => void`                                  | — (required)      | Receives the same items in their new order, during drag and after each keyboard move.                                     |
| `label`     | `string`                                           | `"Reorder items"` | Accessible name of the list.                                                                                              |
| `wrap`      | `boolean`                                          | `false`           | Lets the title and the detail run over several lines. Without it each is cut to one line.                                 |
| `meta`      | `(item, index) => ReactNode`                       | —                 | A quiet note beside the title, worked out from the row and where it stands now, such as "was 3".                          |
| `steppers`  | `boolean`                                          | `false`           | Adds an up and a down button to each row on a touch screen, where a drag cannot reach a row that is scrolled out of view. |
| `className` | `string`                                           | —                 | Extra classes on the list, merged with `cn`.                                                                              |

## Notes

- Only the grip handle starts a drag, so text in the row stays selectable. The handle is a button labelled "Reorder {title}. Position n of N. Use arrow keys."; Up/Down move the row one place and focus stays on the moved handle.
- Each row shows its position number, which rolls in the direction it travelled.
- Pass the same item objects on every render. The list matches rows by identity while one is dragged, so items rebuilt on each render lose the drag.
- With `wrap`, the stepper buttons sit under the words, so a narrow screen does not squeeze the text into a column.
- A drag does not scroll the page. In a list taller than the screen, the arrow keys and, with `steppers`, the buttons on a touch screen reach every row.
- Under reduced motion the row still follows the pointer but drops into place without gliding.
