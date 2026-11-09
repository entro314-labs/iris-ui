# SplitFlap

A split-flap board for short text: tiles shuffle through characters and land left to right, cycling through a list or flipping to each new value, with screen readers given the entry rather than the flips.

## When to use

- A short status, code or label that changes in front of people and deserves a beat: a region, a gate, a build state, a launch countdown word.
- Up to about a dozen characters; the board sets them in capitals.
- For numbers in dashboards and prices, use `SlotText`. For calm in-place label changes, use `TextMorph`. Not for text that changes every second; the flips become noise.

## Usage

```js
const { SplitFlap } = window.Iris

h(SplitFlap, { words: ['Ready', 'Backing up', 'Restoring'] })
h(SplitFlap, { words: [region], align: 'center', length: 10, announce: true })
```

## Props

| Prop       | Type                                     | Default          | Description                                                          |
| ---------- | ---------------------------------------- | ---------------- | -------------------------------------------------------------------- |
| `words`    | `string[]`                               | –                | One entry flips to each new value you pass; several cycle in order.  |
| `hold`     | `number`                                 | `2.4`            | Seconds each entry stays up before the next flips in.                |
| `charset`  | `"alpha" \| "alphanumeric" \| "numeric"` | `"alphanumeric"` | Characters a tile shuffles through before it lands.                  |
| `flips`    | `number`                                 | `8`              | Random characters a tile shows first; `0` flips straight to its own. |
| `length`   | `number`                                 | longest entry    | Number of tiles; shorter entries are padded with blanks.             |
| `align`    | `"start" \| "center" \| "end"`           | `"start"`        | Where shorter entries sit on the board.                              |
| `intro`    | `boolean`                                | `true`           | Flips the first entry in from blank tiles on mount.                  |
| `announce` | `boolean`                                | `false`          | Announce each new entry politely to screen readers.                  |

## Notes

- The tiles are `aria-hidden`; a visually hidden copy holds the entry as written (not in capitals). With `announce` it is a polite, atomic live region that changes once per entry, never per flip.
- Each flap falls in 0.12 s with the `exit` easing and the next rises with `enter`; tiles start 0.06 s apart, left to right. A hidden tab holds its place instead of flipping unseen.
- Reduced motion swaps entries without flipping.
- Tiles read `surface` (upper half), `inset` (lower half), a `line` hinge and a `shadow-hairline` ring, with `rounded-chip`. Type is `font-code` semibold with tabular numerals at `text-3xl`; set another size through `className` and the tiles follow, as they are sized in `em`.
- Changing `words` to a new list starts from its first entry; an array with the same words doesn't restart the board.
