# View

A flex stack on the spacing scale: direction, gap, alignment, padding and wrapping, with dividers drawn between children on request.

## When to use

- Laying out the inside of a card, panel or row without writing flex classes: a list of records, a row of stats, a wrapping set of badges.
- With `divided`, for lists and stat rows that need a hairline between items.
- Layout only: for a background, edge and radius put it inside a `Surface`. For a single line between two blocks use `Divider`.

## Usage

```js
const { View, Surface, StatusPill } = window.Iris;

h(
  Surface,
  { padding: 4 },
  h(
    View,
    { as: "ul", divided: true },
    h(
      View,
      { as: "li", direction: "row", justify: "between", align: "center", paddingY: 3 },
      "capy-eu-1",
      h(StatusPill, { tone: "green" }, "Healthy"),
    ),
    h(
      View,
      { as: "li", direction: "row", justify: "between", align: "center", paddingY: 3 },
      "capy-eu-3",
      h(StatusPill, { tone: "orange" }, "Degraded"),
    ),
  ),
);
```

## Props

| Prop                            | Type                                                                 | Default    | Description                                                                                          |
| ------------------------------- | -------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| `as`                            | `"div" \| "section" \| "ul" \| "ol" \| "li" \| "nav" \| …`           | `"div"`    | Element rendered. `ul` and `ol` lose their bullets and keep list semantics.                          |
| `direction`                     | `"column" \| "row"`                                                  | `"column"` | Stack direction.                                                                                     |
| `gap`                           | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10 \| 12 \| 16 \| 20 \| 24` | –          | Space between children, read from `--space-N`.                                                       |
| `align`                         | `"start" \| "center" \| "end" \| "stretch" \| "baseline"`            | –          | Cross-axis alignment.                                                                                |
| `justify`                       | `"start" \| "center" \| "end" \| "between"`                          | –          | Main-axis distribution.                                                                              |
| `wrap`                          | `boolean`                                                            | `false`    | Lets a row wrap onto more lines.                                                                     |
| `padding / paddingX / paddingY` | spacing step                                                         | –          | Inner space; the axis props win over `padding`.                                                      |
| `divided`                       | `boolean`                                                            | `false`    | A decorative `Divider` between each pair of children, vertical in a row. Fragments are opened first. |
| `grow`                          | `boolean`                                                            | `false`    | Takes the free space of a parent stack.                                                              |

## Notes

- No responsive props: switch direction at a breakpoint with `className` (`md:flex-row`), which wins over the defaults.
- In a list, each divider sits in an `li` hidden from assistive tech, so the list stays valid and its item count is right.
- No motion.
