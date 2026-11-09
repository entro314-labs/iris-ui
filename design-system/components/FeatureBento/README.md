# FeatureBento

A feature grid of cards in four sizes, each with an eyebrow, a title, a line of copy and a visual built from components, under an optional section header. Opt-in pointer effects light, tilt or pull the cards.

## When to use

- The features section of a product page, where a handful of features deserve different weight: one large, a tall one, a few small, two wide.
- Visuals made of real components (status pills, sparklines, avatar groups, progress rings) rather than screenshots, so they stay sharp and follow the theme.
- `glow`, `tilt` and `magnet` for a launch or landing page that wants the grid to answer the pointer. Leave them off in product screens and docs.
- Not for a uniform list of equal features; use a plain grid of `Card`. Not for numbers alone; use `StatsBand`.

## Usage

```js
const { FeatureBento, StatusPill } = window.Iris

h(FeatureBento, {
  eyebrow: 'Features',
  title: 'Managed Postgres, one cell per project',
  items: [
    { size: 'large', eyebrow: 'Cells', title: 'Every project in its own cell', text: '…', visual: h(ProjectList) },
    {
      size: 'small',
      eyebrow: 'Backups',
      title: 'Restore to any second',
      text: '…',
      visual: h(StatusPill, { tone: 'green' }, 'Verified'),
    },
  ],
})

// The same grid, lit and tilting under the pointer.
h(FeatureBento, { title: null, glow: true, tilt: true })
```

## Props

| Prop          | Type                 | Default           | Description                                                                                                  |
| ------------- | -------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `items`       | `FeatureBentoItem[]` | six CapyDB cells  | `{ title, text, eyebrow?, size?, visual? }`, in reading order. `size` is `large`, `wide`, `tall` or `small`. |
| `title`       | `string \| null`     | sample title      | The header title above the grid. `null` leaves the header out.                                               |
| `eyebrow`     | `string`             | `"Features"`      | The header's eyebrow.                                                                                        |
| `index`       | `string`             | `"02"`            | The header's position marker.                                                                                |
| `description` | `ReactNode`          | sample standfirst | The header's standfirst.                                                                                     |
| `glow`        | `boolean`            | `false`           | An accent light follows the pointer: it rims every card border near it and washes the card under it.         |
| `tilt`        | `boolean`            | `false`           | Cards tilt up to 6° toward the pointer, in place of the hover lift.                                          |
| `magnet`      | `boolean`            | `false`           | Cards drift up to 6px toward the pointer, in place of the hover lift. Combines with `tilt`.                  |
| `className`   | `string`             | —                 | Extra classes on the section.                                                                                |

## Notes

- Grid: four columns on containers 900px and wider, two below that, one under 600px. `large` spans two columns and two rows, `wide` two columns, `tall` two rows. Cells are placed in order without reflowing, so six cells as large, tall, small, small, wide, wide fill four columns without gaps.
- Each cell is a list item with an h3 title; the section is labelled by the header's h2. Visuals keep their own semantics; pass `interactive={false}` to a `Sparkline` so cells add no tab stops.
- Hover lifts a cell by 2px with a stronger border and shadow; with reduced motion only the border and shadow change. No entrance animation of its own; visuals such as `Sparkline` animate themselves.
- `glow` tracks the pointer over the whole grid, gaps included, so the rims of neighbouring cards light as it passes between them; the wash shows only on the hovered card. The light sits exactly under the pointer and fades in and out, so it stays on with reduced motion.
- `tilt` and `magnet` follow the pointer on a spring and settle back when it leaves. They replace the 2px lift (border and shadow still change). With reduced motion they are off and the plain hover returns.
- All three are mouse and pen only: touch input is ignored and the hover styles apply only where the device can hover, so a tap never leaves a lit or tilted card. They are decoration: nothing is reachable only through them, and cells stay non-interactive list items.
- The header is a `SectionHeader`. Reads `--surface`, `--line`, `--line-strong`, `--shadow-card`, `--shadow-raised` and `--radius-surface`; `glow` also reads `--accent`, mixed to about 60% for the rim and 7% for the wash (85% and 12% in dark).
