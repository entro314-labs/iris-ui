# StrokeText

A one-line headline whose letters are drawn as outlines one after another and then filled, with the finished state shown under reduced motion.

## When to use

- A hero word or short line on a landing or launch page that should arrive with a beat: a product line, a release name.
- Large display sizes, one line; the outline needs room to read.
- Not for body copy or anything that wraps. For a headline that rises in word by word, use `TextReveal`; for one that animates as it scrolls into view without the drawing, use `InViewTitle`.

## Usage

```js
const { StrokeText } = window.Iris

h('h1', null, h(StrokeText, { text: 'Home happens here', className: 'display-1' }))
h(StrokeText, { text: 'Built on CapyDB', tone: 'series-2', fill: 'fade' })
```

## Props

| Prop          | Type                                                                                                        | Default     | Description                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------- |
| `text`        | `string`                                                                                                    | –           | The text, on one line.                                                       |
| `tone`        | `"accent" \| "ink" \| "green" \| "orange" \| "red" \| "series-1" \| "series-2" \| "series-3" \| "series-4"` | `"accent"`  | Colour of the outline.                                                       |
| `fill`        | `"wipe" \| "fade" \| "none"`                                                                                | `"wipe"`    | How the fill arrives after the outline: a left-to-right wipe, a fade, none.  |
| `trigger`     | `"in-view" \| "mount"`                                                                                      | `"in-view"` | Draws once half of it is on screen, or straight away.                        |
| `duration`    | `number`                                                                                                    | `1.6`       | Seconds each letter's outline takes to draw.                                 |
| `strokeWidth` | `number`                                                                                                    | `1.5`       | Outline width in pixels.                                                     |
| `className`   | `string`                                                                                                    | –           | Typography and fill colour; defaults to the display face, weight 500, `ink`. |

## Notes

- The fill is the real text, so it is selectable and read by screen readers; the outline layer is `aria-hidden`. Wrap it in a heading element when it is one.
- One line only (`white-space: nowrap`). The outline sits on the text's measured baseline and follows font loading and breakpoint changes.
- Letters start drawing 50 ms apart; the fill starts 0.2 s after the draw, lasting half the draw (at least `duration.considered`), with `ease.inOut` for the wipe.
- Reduced motion shows the drawn outline and the fill at once. Change the element's `key` to replay.
- Tokens read: the tone's colour for the outline (`stroke-accent`, `stroke-series-2`…), `font-display`, `tracking-display`, `ink`.
