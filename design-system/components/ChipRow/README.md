# ChipRow

Chips on one line in a space that cannot grow: as many as fit, then a "+N" chip that names the rest in a tooltip and to screen readers.

## When to use

- Tags, labels or assignees in a table cell, a list row or a card footer, where wrapping to a second line would break the layout.
- When every item matters but not all of them have to be visible at once.
- Not for picking or filtering; use `ChipGroup` or `MultiSelect`. Not for editing tags; use `TagInput`. For people, use `AvatarGroup`.

## Usage

```js
const { ChipRow, Badge } = window.Iris;

h(ChipRow, { items: ["search", "hosted index", "CapyDB", "ranking", "embeddings"] });

// Your own chip
h(ChipRow, {
  items: ["pricing", "EUR", "landing page"],
  render: (tag) => h(Badge, { size: "sm", tone: "info" }, tag),
});
```

## Props

| Prop        | Type                          | Default                 | Description                                                                                                  |
| ----------- | ----------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `items`     | `readonly string[]`           | required                | The chips' labels in order. Each label is also its key, so keep them unique.                                 |
| `render`    | `(item: string) => ReactNode` | a small neutral `Badge` | Draws one chip. It is drawn twice (once hidden, for measuring), so avoid ids and one-off side effects in it. |
| `className` | `string`                      | —                       | Extra classes on the row. The row takes its container's width; give the container a width or a grid column.  |

`fitChips(widths, available, overflowWidth, gap = 4)` is exported from the component file: given the chips' widths, the row's width and the "+N" chip's width, it returns how many chips fit beside the "+N" chip (all of them when they fit without it).

## Notes

- Accessibility: the "+N" chip is focusable; focus or hover shows the hidden labels in a `Tooltip`, and screen readers read "+2: ranking, embeddings" from it directly. The measuring copy is `aria-hidden` and invisible.
- Fitting: every chip and the widest "+N" are measured in a hidden twin of the row, and the row is fitted again when it resizes, when the items change and when web fonts finish loading (`document.fonts` `loadingdone`). Until the first measurement, as in server rendered HTML, every chip shows and the row clips what does not fit.
- No motion of its own; the default chips are `Badge`s, which keep still under reduced motion.
- Reads `--line`, `--hover`, `--ink-2` through `Badge`.
