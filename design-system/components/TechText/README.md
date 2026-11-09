# TechText

A word drawn like a type specimen in a design tool: the letter under the pointer turns into a dashed outline inside an accent selection frame, and letters can be dragged, thrown and made to jump.

## When to use

- A product name or short line in a hero, a launch page or an empty state for a developer or design tool, where the word itself is the picture: "CapyDB", "Polaris", "Home happens here".
- One short line; it never wraps and shrinks to fit its box.
- Not for headings people read to find their way, or for running text; use `Text` or `SectionHeader`. For a status line that shows work in progress, use `TextShimmer`; for a value that changes, `SlotText`.

## Usage

```js
const { TechText } = window.Iris

h(TechText, { text: 'CapyDB' })
h(TechText, { text: 'Polaris', reveal: 'area', guides: true, style: { fontSize: 'var(--text-4xl)' } })
h(TechText, { text: 'Home happens here', intro: 'metrics', interactive: false })
```

## Props

| Prop          | Type                                          | Default    | Description                                                                                               |
| ------------- | --------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| `text`        | `string`                                      | –          | The word or short line (required). Stays on one line and shrinks to fit the box.                          |
| `intro`       | `"none" \| "type" \| "assemble" \| "metrics"` | `"none"`   | How the text arrives once on screen: typed, assembled from pixels, or filled in between its metric lines. |
| `reveal`      | `"letter" \| "area"`                          | `"letter"` | The letter under the pointer becomes a dashed outline, or a round lens shows the outlines beneath it.     |
| `guides`      | `boolean`                                     | `false`    | Draws the baseline, x-height, cap height and descender lines while a letter is selected.                  |
| `sweep`       | `boolean`                                     | `true`     | Glides the selection across the word on its own while the pointer is away.                                |
| `interactive` | `boolean`                                     | `true`     | Letters can be dragged and spring home, and a click makes one jump with a ripple; adds keyboard control.  |
| `className`   | `string`                                      | –          | Typography and colour. Defaults to `font-display text-5xl font-semibold tracking-display text-ink`.       |
| `style`       | `CSSProperties`                               | –          | Inline styles on the element, such as a `fontSize` from a token.                                          |

## Notes

- Typography comes from the element itself: font family, weight, size, letter spacing, `text-align` and colour are read from its computed style, so set them with classes as for any text. The font size is the largest the word gets; it shrinks to fit the width. The box is `2em` tall by default and fills its width; set a height to change it.
- The selection frame, its handles, specks, labels and guides use `--accent`. Override with `--tech-text-accent` on the element or a parent. Labels are set in `--font-code` at `--text-micro`.
- Drawn on a canvas at the device pixel ratio and redrawn when the theme changes, the box resizes or the web font loads. Nothing draws while it is off screen; an intro waits until it can be seen.
- Keyboard (when `interactive`): Tab focuses the word and selects the first letter; Left and Right arrows, Home and End pick a letter; Enter or Space makes it jump; Shift with an arrow throws it and it springs back; Escape clears the selection. The element is a `group` labelled with the text and these keys. With `interactive={false}` it is an `img` labelled with the text and takes no focus.
- Reduced motion: no intro, no sweep, no jumps or throws, no specks; a dragged letter returns home at once, and the frame and lens move without easing. Hover outlines and the frame still fade in.
- Touch scrolls vertically over the word; a horizontal drag on a letter moves it.
