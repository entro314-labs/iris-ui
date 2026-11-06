# Indicator

A dot or a count pinned to the corner of an avatar, icon button or tab, cut out by a ring, rolling to new counts and scaling in and out as it appears and goes.

## When to use

- Unread or new items on something that opens them: notifications, an inbox, new matches on a profile.
- A dot for "something changed" or, with `pulse`, "live now".
- Not as a label with words; use `Badge` or `StatusPill`. For online and offline on an avatar, Avatar's own `status` is enough.

## Usage

```js
const { Indicator, Button, Avatar } = window.Iris;

h(
  Indicator,
  { count: 3, label: "3 unread notifications" },
  h(Button, { variant: "secondary", "aria-label": "Notifications" }, bellIcon),
);
h(
  Indicator,
  { shape: "circle", tone: "success", pulse: true, placement: "bottom-end", label: "Live now" },
  h(Avatar, { name: "Thanos Galanis", size: "lg" }),
);
```

## Props

| Prop        | Type                                                          | Default     | Description                                                                                 |
| ----------- | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode`                                                   | –           | The anchor element.                                                                         |
| `count`     | `number`                                                      | –           | The number shown; without it the indicator is a dot. Hidden at 0.                           |
| `max`       | `number`                                                      | `99`        | Larger counts show as `99+`.                                                                |
| `showZero`  | `boolean`                                                     | `false`     | Keeps a count of 0 visible.                                                                 |
| `hidden`    | `boolean`                                                     | `false`     | Hides it with the exit animation.                                                           |
| `tone`      | `"danger" \| "accent" \| "success" \| "warning" \| "neutral"` | `"danger"`  | Fill colour.                                                                                |
| `placement` | `"top-end" \| "top-start" \| "bottom-end" \| "bottom-start"`  | `"top-end"` | Corner; `start` and `end` follow the writing direction.                                     |
| `shape`     | `"rect" \| "circle"`                                          | `"rect"`    | `circle` moves it onto a round anchor's edge instead of its box corner.                     |
| `pulse`     | `boolean`                                                     | `false`     | A slow ring pulsing out from a dot.                                                         |
| `label`     | `string`                                                      | –           | Read by screen readers while the indicator shows; the indicator itself is hidden from them. |

## Notes

- The cut-out ring uses `--indicator-ring` (default `--surface`); set it to the colour behind the anchor when that is not a surface.
- Motion: scales in and out on the `snappy` spring and rolls a changed count upward. Reduced motion fades instead and drops the pulse.
- Keyframes `indicator-pulse` live in the foundation's `animations.css`.
