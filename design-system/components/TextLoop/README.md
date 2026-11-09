# TextLoop

A phrase that loops along a curved band — a wave, an arch or a figure eight — gliding to a stop on hover, draggable and flingable, and still under reduced motion.

## When to use

- A decorative band across a hero, a launch banner or a section break: a product line, a release name, "Home happens here".
- Short phrases that read on as they repeat; the separator closes the loop.
- Not for logos, cards or anything that isn't one line of text in a straight row; use `Marquee`. For a small stamp turning around a mark, use `CircularText`. Not for content people must read to act.

## Usage

```js
const { TextLoop } = window.Iris

h(TextLoop, { text: 'Home happens here', shape: 'wave', fade: true, draggable: true })
h(TextLoop, { text: 'Built on CapyDB', shape: 'arch', tone: 'ink', direction: 'right' })
```

## Props

| Prop           | Type                             | Default    | Description                                                                  |
| -------------- | -------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| `text`         | `string`                         | –          | The phrase; it repeats with the separator to fill the path.                  |
| `shape`        | `"wave" \| "arch" \| "infinity"` | `"wave"`   | The path the text follows.                                                   |
| `speed`        | `number`                         | `90`       | Path units per second; wave and arch paths are 1200 units wide.              |
| `direction`    | `"left" \| "right"`              | `"left"`   | Travel direction.                                                            |
| `separator`    | `string`                         | `"·"`      | Set between repeats.                                                         |
| `ribbon`       | `boolean`                        | `true`     | Sets the text on a filled band; without it the text takes the tone colour.   |
| `tone`         | `"accent" \| "ink"`              | `"accent"` | Band colour, or text colour without a band.                                  |
| `fade`         | `boolean`                        | `false`    | Fades the loop into its left and right edges.                                |
| `pauseOnHover` | `boolean`                        | `true`     | Glides to a stop under the pointer.                                          |
| `paused`       | `boolean`                        | `false`    | Glides to a stop, for a Pause control nearby.                                |
| `draggable`    | `boolean`                        | `false`    | Drag and fling the text; also makes it a tab stop with arrow keys and Space. |

## Notes

- The loop is one graphic (`role="img"`, `aria-roledescription="moving text"`) labelled with `text`, so screen readers read the phrase once; the repeated SVG text is hidden.
- With `draggable`, Left and Right arrows push the text the way a fling does and Space (or Enter) pauses and resumes it. Without it, hover and `paused` stop the loop, as in `Marquee`.
- Stopping and starting glide over `duration.considered` with the `inOut` easing; flings decay over about half a second. The loop only runs while it is on screen.
- Reduced motion holds the text still on its path; drag and arrow keys still move it, without a fling.
- The band reads `accent` or `ink`; text on it `on-accent` or `surface`; plain text `accent-ink` or `ink`. Type is `font-display` semibold. The SVG scales with its width; each shape has its own aspect ratio.
