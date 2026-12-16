# BarList

A ranked list with a bar behind each row in proportion to its value: top pages, countries, referrers, campaigns, journeys.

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

| Prop             | Type                                          | Default   | Description                                                                                                                         |
| ---------------- | --------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `items`          | `BarListItem[]`                               | required  | Rows in display order: `key`, `label` (any markup), `value`, and optional `formattedValue`, `title`, `href`, `leading`, `onSelect`. |
| `total`          | `number`                                      | —         | The whole the bars are a share of. Left out, the largest value fills its row.                                                       |
| `showPercentage` | `boolean`                                     | `false`   | Adds a share column: `value / total`, or of the sum of values.                                                                      |
| `maxHeight`      | `number \| string`                            | —         | Caps the height; the rest scrolls with soft edges.                                                                                  |
| `loading`        | `boolean`                                     | `false`   | Pulsing placeholder rows instead of the list.                                                                                       |
| `loadingRows`    | `number`                                      | `5`       | Placeholder rows while loading.                                                                                                     |
| `error`          | `unknown`                                     | —         | Any truthy value shows the error state; a failed load never reads as an empty list.                                                 |
| `onRetry`        | `() => void`                                  | —         | Adds a retry button to the error state.                                                                                             |
| `label`          | `string`                                      | —         | Accessible name of the list.                                                                                                        |
| `locale`         | `string`                                      | `"en-US"` | Language of the default value and percent formats.                                                                                  |
| `labels`         | `{ loading?, error?, retry?, empty?, open? }` | English   | Words for the states and the link's name.                                                                                           |
| `className`      | `string`                                      | —         | Merged onto the root.                                                                                                               |

## Notes

- Accessibility: a `<ul>`; a row with `onSelect` is a real button, a row with `href` has a link named "Open … in a new tab". Loading is announced politely; the error state is an alert.
- Style: Aurora (see `@/lib/aurora`): each bar is light that fades in from the left and glows at its tip; pointing at a row brightens it.
- Motion: bars grow from the left row by row the first time the list is seen and spring to new values; rows that change rank glide to their place; text values roll digit by digit. Reduced motion shows changes at once.
- Reads `--accent`, `--ink`, `--ink-2`, `--ink-3`, `--line-strong` and `--surface`.
