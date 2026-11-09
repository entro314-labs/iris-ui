# FolderFloat

A folder that opens to let its notes float out: the front flap tips forward, the notes spring up into loose rows above it, then drift, bump into each other and can be dragged around.

## When to use

- A playful entry point to a few short items that belong together: review notes on a spec, saved prompts, a handful of quick replies.
- When choosing one of four to six short labels is the whole task and the moment can afford some delight.
- Not for a regular list of actions; use `DropdownMenu`. Not for showing and hiding a panel of content; use `Disclosure`. Not for long or many items: the notes fan out in a fixed 376px-wide area.

## Usage

```js
const { FolderFloat } = window.Iris

h(FolderFloat, {
  label: 'Search spec review',
  sublabel: '4 notes from Nefeli',
  items: [
    { value: 'empty', label: 'Tighten the empty state' },
    { value: 'type', label: 'Show the document type' },
    { value: 'owner', label: 'Owner on hover' },
    { value: 'keys', label: 'Keyboard first' },
  ],
  onSelect: (item) => openComment(item.value),
})
```

## Props

| Prop            | Type                                 | Default       | Description                                                                                                         |
| --------------- | ------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------- |
| `items`         | `{ value: string; label: string }[]` | required      | The notes. `value` is the key; keep labels short, they don't wrap.                                                  |
| `label`         | `string`                             | required      | Name on the folder's front, and the accessible name of the group.                                                   |
| `sublabel`      | `string`                             | `"<n> items"` | Second line on the front.                                                                                           |
| `trigger`       | `'hover' \| 'click'`                 | `'hover'`     | `hover` opens while a mouse is over it (a click, tap or Enter still toggles); `click` opens only on click or Enter. |
| `defaultOpen`   | `boolean`                            | `false`       | Starts open.                                                                                                        |
| `onOpenChange`  | `(open: boolean) => void`            | —             | Called when the folder opens or closes.                                                                             |
| `onSelect`      | `(item) => void`                     | —             | Called when a note is chosen (click, tap, Enter or Space). A drag never chooses.                                    |
| `closeOnSelect` | `boolean`                            | `true`        | Closes the folder after a note is chosen.                                                                           |
| `className`     | `string`                             | —             | Extra classes on the root.                                                                                          |

## Notes

- The component's box is the 200 × 162px folder; the notes float above it and overflow the box, up to 188px either side of its centre and about 170px above. Leave that room free (the preview pads its stage).
- Keyboard: the folder is a button with `aria-expanded` that opens and closes it. Open notes are buttons, reachable with Tab; Enter or Space chooses one, the arrow keys push the focused note around (the keyboard's way to drag), and Escape closes the folder and returns focus to it. Closed notes are `inert`. Hover opening listens to mouse pointers only, so a tap on a touch screen opens it once instead of opening and closing.
- Motion: the flap tips on the smooth spring. Each note springs from inside the folder to its place, one after another, then a small hand-written loop takes over: the notes drift on slow currents, collide as boxes, stay inside the area above the folder, and can be dragged and flung. Closing springs them back inside and fades them out. No physics library is involved.
- With reduced motion the flap stays put, the loop never runs, and the notes fade in and out at their places.
- Reads `--surface`, `--line-strong`, `--ink`, `--ink-2`, `--accent`, `--shadow-raised`, `--shadow-hairline`, `--radius-card`, `--radius-chip` and `--radius-button`.
