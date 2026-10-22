# ArcSegmentedControl

A pill track of options where a shared selection slides between segments, scrolling with edge fades when it overflows.

## When to use
- Switching between a small set of related views or filters: List / Board / Timeline, time ranges.
- Options can carry an `accessory`, such as a count badge.
- For one choice with explanations use `RadioGroup`; for page-level sections use `Tabs`. beautiful-ui's `SegmentedControl` is also available; this is arc's version.

## Usage
```js
const { ArcSegmentedControl } = window.Arcade;
function ViewSwitch() {
  const [view, setView] = React.useState("board");
  return h(ArcSegmentedControl, {
    label: "View",
    value: view,
    onValueChange: setView,
    options: [
      { value: "list", label: "List" },
      { value: "board", label: "Board" },
      { value: "timeline", label: "Timeline" },
    ],
  });
}
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `options` | `{ value: string; label: string; accessory?: ReactNode }[]` | required | Segments; `accessory` renders after the label. |
| `value` | `string` | required | Selected value (controlled). |
| `onValueChange` | `(value: string) => void` | required | Called with the new value. |
| `label` | `string` | – | Accessible name for the group. |
| `onOptionIntent` | `(value: string) => void` | – | Called on pointer enter or focus, before choosing; use it to prefetch. |
| `className` | `string` | – | Extra class on the root. |

## Notes
- `role="group"` of buttons with `aria-pressed`; only the selected one is a tab stop and Arrow keys, Home and End move the selection like a tab list.
- When options overflow the container the track scrolls inside itself, fades only the side with more content, and keeps the selected option in view.
- Reduced motion snaps the selection instead of sliding it. Reads `--surface-muted`, `--border`, `--foreground`, `--text-muted`, `--radius-control`.

Source: arc-library `registry/components/segmented-control`
