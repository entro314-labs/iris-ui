# SpotlightMark

The Iris UI mark drawn as an etched outline whose highlight follows the pointer anywhere on the page.

## When to use

- A hero, an about page, a 404 or a footer that should feel alive without a video.
- Large: from about 96px up; below that, use the plain mark.
- Not as the header logo; there the mark sits still beside the name.

## Usage

```js
const { SpotlightMark } = window.Iris;

h(SpotlightMark, { size: 240, label: "Iris UI" });
```

## Props

| Prop        | Type     | Default | Description                                                                      |
| ----------- | -------- | ------- | -------------------------------------------------------------------------------- |
| `size`      | `number` | `240`   | Width and height in px.                                                          |
| `label`     | `string` | —       | Names the mark as an image. Leave it out where it is decoration beside the name. |
| `className` | `string` | —       | Extra classes on the `svg`.                                                      |

## Notes

- The highlight is a radial gradient on the outline whose centre springs after the pointer's place in the window. It only listens while the mark is near the viewport, and not at all on touch-only devices or with reduced motion, where it rests at the centre.
- Pressing turns the bloom a little and tightens it on a spring, with a short haptic tap on touch devices (`haptic` from the lib).
- Reads `--accent` (the highlight), `--line-strong` (the outline), `--ink` (the hatching) and `--surface`.
