# Tooltip

A short text label that appears on hover or keyboard focus to name an unfamiliar control.

## When to use

- Icon-only buttons in toolbars, where the label is otherwise hidden.
- Brief clarifications of a control's effect, a few words long.
- Not for rich or interactive content: use `HoverCard` (read only) or `Popover` (interactive). Never put essential instructions only in a tooltip.

## Usage

```js
const { Tooltip } = window.Iris

h(
  Tooltip,
  { content: 'Summarize note · 5 credits', side: 'top' },
  h('button', { type: 'button', 'aria-label': 'Summarize note' }, sparkleIcon),
)
```

## Props

| Prop       | Type                                     | Default | Description                                                                                       |
| ---------- | ---------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `content`  | `ReactNode`                              | —       | Required. String or number content cross-fades and the bubble resizes when it changes while open. |
| `children` | `ReactElement`                           | —       | Required. A single focusable element that accepts a ref; it becomes the trigger (`render`).       |
| `side`     | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Preferred side; flips on collision.                                                               |
| `disabled` | `boolean`                                | `false` | Keeps the bubble closed; the trigger renders as usual. For a label only some states need.         |

## Notes

- Opens after 250 ms. While any tooltip is open, and for 300 ms after the last closes, the next one opens instantly without travel, so scanning a toolbar feels immediate.
- Each Tooltip is its own Base UI root; no app-level provider is needed. Open state is internal, so it cannot be forced open from props. The bubble is visual only (no `role="tooltip"`), so the trigger needs its own accessible name.
- Keyboard focus opens it and Escape closes it. The trigger still needs its own accessible name (`aria-label`); the tooltip is supplementary.
- `children` must be one element that passes its props and `ref` on to a DOM element, since the tooltip's handlers ride on them. Plain elements, `Button`, and the icon-only Iris controls do: `CopyButton`, `DropdownMenu`, `ShareMenu`, `BellButton`, `ThemeSwitch`, `NotificationCenter` and `UserMenu`. Most of those also take `tooltip` to show their own label without a wrapper.
- Reduced motion removes the travel and blur.
- Colours come from `--tooltip-bg`, `--tooltip-fg` and `--tooltip-border` (the surface, so the bubble is light in light and dark in dark) with `--shadow-floating` and `--radius-control`.
