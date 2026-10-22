# CardStack

A deck of cards reviewed one at a time: throw the top card left or right, or use the buttons and arrow keys, with undo.

## When to use
- Quick, one-by-one triage where each item deserves a moment: shortlisting candidates, destinations or design options.
- When the decision is binary (pass / keep) and order of review does not matter.
- Use a list or **SortableDataTable** when people need to compare items side by side, and **Carousel** to browse without deciding.

## Usage
```js
const { CardStack } = window.Arcade;

h(CardStack, {
  items: candidates,
  getKey: c => c.id,
  getLabel: c => c.name,
  renderCard: c => h(CandidateFace, { candidate: c }),
  labels: { left: "Pass", right: "Shortlist" },
  outcomes: { left: "passed", right: "shortlisted" },
  onDecide: (c, side) => save(c.id, side),
  renderEmpty: reset => h(ArcButton, { onClick: reset }, "Start over")
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | `T[]` | — (required) | Cards in order; the first is on top. |
| `getKey` | `(item) => string` | — (required) | Stable key. |
| `getLabel` | `(item) => string` | — (required) | Short name used in the card's label and announcements. |
| `renderCard` | `(item) => ReactNode` | — (required) | Card content. The stack draws the surface (border, radius, background); you fill it. |
| `onDecide` / `onUndo` / `onReset` | callbacks | — | `(item, "left" \| "right")` for decide and undo; `onReset()` when all cards come back. |
| `labels` | `{ left: string; right: string }` | `{ left: "Pass", right: "Keep" }` | Button labels and the stamps shown while dragging. |
| `outcomes` | `{ left: string; right: string }` | — | Past tense for announcements ("skipped", "shortlisted"). |
| `label` | `string` | `"Cards"` | Accessible name for the stack. |
| `renderEmpty` | `(reset) => ReactNode` | — | Shown once every card is decided. |

## Notes
- Keyboard: Left/Right decide, Backspace or Cmd/Ctrl+Z undoes. Instructions are provided as a visually hidden hint and each decision is announced in a polite live region.
- Card height is fixed by the `--card-height` custom property (19rem); keep content within it.
- Under reduced motion cards fade instead of flying, and undone cards fade back in at home.

Source: arc-library `registry/components/card-stack`
