# Divider

A hairline between two pieces of content, horizontal or vertical, in three tones, with an optional label set into the line.

## When to use

- Between groups in a list, a form or a settings panel, where spacing alone does not separate them.
- With a label: "or" between two sign-in methods, a date heading in an activity feed.
- Vertical, between inline facts or toolbar groups: a cell, its region and its node count.
- Not as a decorative section break on a landing page; use `WaveDivider` or `SignalLine`.

## Usage

```js
const { Divider } = window.Iris;

h(Divider, { label: "or" });
h(Divider, { label: "Today", align: "start", tone: "soft" });
h(
  "div",
  { style: { display: "flex", gap: 12 } },
  h("span", null, "CapyDB"),
  h(Divider, { vertical: true }),
  h("span", null, "EU North"),
);
```

## Props

| Prop         | Type                              | Default     | Description                                                                                     |
| ------------ | --------------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `vertical`   | `boolean`                         | `false`     | Runs top to bottom and stretches to the height of its flex row (at least 16px).                 |
| `tone`       | `"soft" \| "default" \| "strong"` | `"default"` | Line colour: `--line-soft`, `--line` or `--line-strong`.                                        |
| `label`      | `ReactNode`                       | –           | Short text set into a horizontal line. Ignored when `vertical`.                                 |
| `align`      | `"start" \| "center" \| "end"`    | `"center"`  | Where the label sits; `start` and `end` drop the line on that side.                             |
| `flush`      | `boolean`                         | `false`     | Pulls the line 1px back so it stands in for the border of the box before it and takes no space. |
| `decorative` | `boolean`                         | `false`     | Hides it from assistive tech instead of announcing a separator.                                 |
| `...props`   | `HTMLAttributes<HTMLDivElement>`  | –           | `className`, `style`, `id` and the rest go to the root.                                         |

## Notes

- `role="separator"` with `aria-orientation`. A separator's children are not read, so a string `label` becomes its `aria-label`.
- No motion. The line colour is the `--divider-color` custom property, so `className` can set any other token.
