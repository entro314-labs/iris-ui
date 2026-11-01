# FeatureBento

A feature grid of cards in four sizes, each with an eyebrow, a title, a line of copy and a visual built from components, under an optional section header.

## When to use

- The features section of a product page, where a handful of features deserve different weight: one large, a tall one, a few small, two wide.
- Visuals made of real components (status pills, sparklines, avatar groups, progress rings) rather than screenshots, so they stay sharp and follow the theme.
- Not for a uniform list of equal features; use a plain grid of `Card`. Not for numbers alone; use `StatsBand`.

## Usage

```js
const { FeatureBento, StatusPill } = window.Iris;

h(FeatureBento, {
  eyebrow: "Features",
  title: "Managed Postgres, one cell per project",
  items: [
    { size: "large", eyebrow: "Cells", title: "Every project in its own cell", text: "…", visual: h(ProjectList) },
    {
      size: "small",
      eyebrow: "Backups",
      title: "Restore to any second",
      text: "…",
      visual: h(StatusPill, { tone: "green" }, "Verified"),
    },
  ],
});
```

## Props

| Prop          | Type                 | Default           | Description                                                                                                  |
| ------------- | -------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `items`       | `FeatureBentoItem[]` | six CapyDB cells  | `{ title, text, eyebrow?, size?, visual? }`, in reading order. `size` is `large`, `wide`, `tall` or `small`. |
| `title`       | `string \| null`     | sample title      | The header title above the grid. `null` leaves the header out.                                               |
| `eyebrow`     | `string`             | `"Features"`      | The header's eyebrow.                                                                                        |
| `index`       | `string`             | `"02"`            | The header's position marker.                                                                                |
| `description` | `ReactNode`          | sample standfirst | The header's standfirst.                                                                                     |
| `className`   | `string`             | —                 | Extra classes on the section.                                                                                |

## Notes

- Grid: four columns on containers 900px and wider, two below that, one under 600px. `large` spans two columns and two rows, `wide` two columns, `tall` two rows. Cells are placed in order without reflowing, so six cells as large, tall, small, small, wide, wide fill four columns without gaps.
- Each cell is a list item with an h3 title; the section is labelled by the header's h2. Visuals keep their own semantics; pass `interactive={false}` to a `Sparkline` so cells add no tab stops.
- Hover lifts a cell by 2px with a stronger border and shadow; with reduced motion only the border and shadow change. No entrance animation of its own; visuals such as `Sparkline` animate themselves.
- The header is a `SectionHeader`. Reads `--surface`, `--line`, `--line-strong`, `--shadow-card`, `--shadow-raised` and `--radius-surface`.
