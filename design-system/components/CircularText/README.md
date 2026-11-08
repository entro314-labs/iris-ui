# CircularText

Text set around a circle that turns slowly, sized from its own length, with room for a mark in the middle; still under reduced motion.

## When to use

- A stamp or badge beside a call to action, a hero or a footer: a product line, "Scroll to explore", a release name.
- Short, repeatable phrases; end with a separator such as `·` so the loop reads on.
- Not for anything people must read to act; it turns and is hard to scan. Not for a heading; use `Text` or `SectionHeader`.

## Usage

```js
const { CircularText } = window.Iris

h(CircularText, { text: 'Home happens here · MyRoomie · ', center: h(Mark) })
```

## Props

| Prop          | Type        | Default               | Description                                                       |
| ------------- | ----------- | --------------------- | ----------------------------------------------------------------- |
| `text`        | `string`    | –                     | The characters set around the ring.                               |
| `charSpacing` | `number`    | `1`                   | Space between characters in character widths; larger rings grow.  |
| `fontSize`    | `string`    | `"var(--text-label)"` | Character size; the diameter follows from it and the text length. |
| `spin`        | `boolean`   | `true`                | Turns the ring counter-clockwise.                                 |
| `duration`    | `number`    | `16`                  | Seconds per turn.                                                 |
| `center`      | `ReactNode` | –                     | Content in the middle of the ring.                                |

## Notes

- The ring is hidden from assistive tech and a visually hidden copy of `text` is read instead.
- The radius is computed in CSS from the character count with `sin()`, so the ring closes for any length.
- Reduced motion stops the turn. Keyframes `circular-text-spin` live in the foundation's `animations.css`.
