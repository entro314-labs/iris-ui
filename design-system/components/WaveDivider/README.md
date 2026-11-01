# WaveDivider

A decorative band of three thin swells drifting past each other at different speeds, used to separate two sections.

## When to use

- Between two sections of a page or a long panel, where a rule would feel too hard and empty space too loose.
- On calm, reflective content: a summary, a pause between steps, a landing page.
- Not as a loading or progress signal; use `Progress` or `Skeleton`. Not behind a heading; use `SignalLine`. For a plain divider, use a border.

## Usage

```js
const { WaveDivider } = window.Iris;

h(React.Fragment, null, h(SectionOne), h(WaveDivider, { height: 80 }), h(SectionTwo));
```

## Props

| Prop        | Type     | Default | Description                                                             |
| ----------- | -------- | ------- | ----------------------------------------------------------------------- |
| `height`    | `number` | `96`    | Height of the band in px. It always spans the full width of its parent. |
| `speed`     | `number` | `1`     | Drift speed as a multiple of the default; `2` drifts twice as fast.     |
| `className` | `string` | —       | Extra classes on the band.                                              |

## Notes

- Decorative: the band is `aria-hidden` and ignores the pointer.
- Motion: each swell drifts in a loop of 26s, 38s or 47s (divided by `speed`), the middle one in the other direction. The loop has no seam. With reduced motion the swells stand still.
- Reads `--accent`, `--series-4` and `--series-2`, at low opacity, so it sits on any surface in both themes.
