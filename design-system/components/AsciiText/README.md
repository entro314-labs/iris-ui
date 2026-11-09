# AsciiText

A word drawn as moving ASCII art in the code face: it sits on a gently tilting, waving plane, decodes in from noise, and answers the pointer with tilt, scrambled characters and click ripples.

## When to use

- A decorative hero or section mark for a developer-facing product: a product name, a release name, one short word.
- Inside a framed box with a fixed height, such as a hero panel or a feature tile.
- Not for anything people must read to act, and not more than once per view. For a headline that animates in as plain text, use `TextReveal` or `StrokeText`.

## Usage

```js
const { AsciiText } = window.Iris

h(AsciiText, { text: 'CapyDB', className: 'hero-panel' }) // the box needs a height
h(AsciiText, { text: 'Nami', tone: 'series', interactive: false })
```

## Props

| Prop          | Type                            | Default    | Description                                                                  |
| ------------- | ------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| `text`        | `string`                        | –          | The word or short phrase.                                                    |
| `tone`        | `"accent" \| "ink" \| "series"` | `"accent"` | Character colours: accent, ink, or chart series 1–3 from the centre outward. |
| `cellSize`    | `number`                        | `6`        | Height of one character cell in pixels; smaller is finer and busier.         |
| `interactive` | `boolean`                       | `true`     | Tilts toward the pointer, scrambles characters near it, ripples on click.    |
| `className`   | `string`                        | –          | Size and layout. The box fills its width and defaults to a 160px height.     |

## Notes

- The word is scaled to fill the box's height or width, whichever it meets first, so short boxes give coarser letters; lower `cellSize` for those.
- Drawn with WebGL2 in one full-screen triangle; the frame loop runs only while the box is on screen and the tab is visible, at most 2× device pixels.
- The characters and the word use the code face read from the element's computed `font-family` (`--font-code`); nothing is loaded from the network. They are redrawn when web fonts finish loading.
- Colours are read from the element with `getComputedStyle` at runtime and re-read when `data-theme`, `data-accent` or the colour scheme changes: `--accent-ink`/`--accent` (accent), `--ink`/`--ink-2` (ink) or `--series-1..3` (series), over `--accent-tint` or `--hover-2` where the word's shape shows through.
- Without WebGL2, or under reduced motion, the word is shown as still text in the code face and the tone's colour.
- The word is read by screen readers from a visually hidden copy; the canvas is `aria-hidden`. The pointer effects are decoration only, so there is nothing to focus or operate.
