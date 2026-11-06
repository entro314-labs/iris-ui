# Spinner

An indicator for work of unknown length: a turning ring for controls, a ring of fading bars for panels, or three dots for a reply being written.

## When to use

- A wait of unknown length that blocks one area: a list loading, a backup restoring, a reply being drafted.
- `ring` inside or beside controls, `bars` for a panel or page, `dots` where text will appear.
- Not when the share done is known; use `Progress` or `ProgressRing`. Not for a button's own wait; use `Button` `loading` or `StatusButton`. For a layout placeholder, use `Skeleton`.

## Usage

```js
const { Spinner } = window.Iris;

h("div", null, h(Spinner, { size: "sm", label: "Loading viewings" }), " Loading viewings for Pangrati");
h(Spinner, { variant: "dots", tone: "muted", label: false });
```

## Props

| Prop      | Type                               | Default     | Description                                                                                 |
| --------- | ---------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `variant` | `"ring" \| "bars" \| "dots"`       | `"ring"`    | The indicator drawn.                                                                        |
| `size`    | `"xs" \| "sm" \| "md" \| "lg"`     | `"md"`      | 12, 16, 20 or 28px; `dots` is half as tall.                                                 |
| `tone`    | `"current" \| "muted" \| "accent"` | `"current"` | Colour: the surrounding text, `--ink-3` or `--accent`.                                      |
| `label`   | `string \| false`                  | `"Loading"` | Read by screen readers. `false` hides the spinner from them when nearby text says the same. |

## Notes

- With a label it is `role="status"` holding visually hidden text; with `label={false}` it is `aria-hidden`.
- Reduced motion: the ring stops turning and the dots stop rising, and both breathe in opacity instead; the bars only ever fade.
- Keyframes live in the foundation's `animations.css` (`spinner-bar`, `spinner-dot`, `spinner-breathe`).
