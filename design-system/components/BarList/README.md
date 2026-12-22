# BarList

A ranked list with a solid block behind each name in proportion to its value: top pages, countries, referrers, campaigns, journeys.

## When to use

- A top-N list inside a dashboard card, where the label and the exact number matter and the bar gives the proportion at a glance.
- Rows that link out (`href`, an arrow on hover and focus) or filter the view (`onSelect`, the row becomes a button).
- Data that refreshes: a row whose `key` stays glides to its new place and its value rolls.
- Not for a titled card with its own view switch and change against a period; use `BreakdownCard`. Not for a funnel of steps; use `FunnelChart`.

## Usage

```js
const { BarList } = window.Iris

h(BarList, {
  label: 'Top pages',
  items: [
    { key: '/', label: '/', value: 4210, href: 'https://entrolytics.dev/' },
    { key: '/pricing', label: '/pricing', value: 1840 },
    { key: '/docs', label: '/docs', value: 1620 },
  ],
  maxHeight: 300,
})
```

## Props

| Prop             | Type                                          | Default   | Description                                                                                                                                                                        |
| ---------------- | --------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`          | `BarListItem[]`                               | required  | Rows in display order: `key`, `label` (any markup), `value`, and optional `formattedValue`, `title`, `href`, `leading`, `onSelect`.                                                |
| `total`          | `number`                                      | —         | The whole the bars are a share of. Left out, the largest value fills its row.                                                                                                      |
| `showPercentage` | `boolean`                                     | `false`   | Adds a share column: `value / total`, or of the sum of values.                                                                                                                     |
| `maxHeight`      | `number \| string`                            | —         | Caps the height; the rest scrolls with soft edges.                                                                                                                                 |
| `loading`        | `boolean`                                     | `false`   | Pulsing placeholder rows instead of the list.                                                                                                                                      |
| `loadingRows`    | `number`                                      | `5`       | Placeholder rows while loading.                                                                                                                                                    |
| `error`          | `unknown`                                     | —         | Any truthy value shows the error state; a failed load never reads as an empty list.                                                                                                |
| `onRetry`        | `() => void`                                  | —         | Adds a retry button to the error state.                                                                                                                                            |
| `label`          | `string`                                      | —         | Accessible name of the list.                                                                                                                                                       |
| `locale`         | `string`                                      | `"en-US"` | Language of the default value and percent formats.                                                                                                                                 |
| `labels`         | `{ loading?, error?, retry?, empty?, open? }` | English   | Words for the states and the link's name.                                                                                                                                          |
| `surface`        | `'plain' \| 'flood'`                          | `'plain'` | `flood` makes the list a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`      | `string`                                      | —         | Merged onto the root.                                                                                                                                                              |

## Notes

- Accessibility: a `<ul>`; a row with `onSelect` is a real button, a row with `href` has a link named "Open … in a new tab". Loading is announced politely; the error state is an alert.
- Style: Tiles (see `@/lib/tiles`): each bar is a solid block coloured by its value along the ramp. The label lies on it and turns to ink where the block ends; `leading` and the numbers stand beside it, so every bar is measured on the same width. The row you point at turns to ink.
- A label's text takes its colour from the bar, so leave text colours out of `label` markup.
- `surface: 'flood'` puts the bars in white on a card that takes the colour of the row you point at, or of the largest value at rest.
- Motion: bars grow from the left row by row the first time the list is seen and spring to new values; rows that change rank glide to their place; text values roll digit by digit. Reduced motion shows changes at once.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--surface`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--hover-2` (placeholders) and `--accent` (focus); `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
