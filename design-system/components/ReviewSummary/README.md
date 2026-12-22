# ReviewSummary

The average rating with its stars, a histogram that filters the reviews by star, average scores per aspect, and the review snippets.

## When to use

- A listing's, a building's or a host's reviews at a glance, with the detail one step away.
- Not for collecting a rating; use `Rating`.

## Usage

```js
const { ReviewSummary } = window.Iris

h(ReviewSummary, {
  label: 'Pangrati house',
  reviews: [
    {
      id: 'r1',
      author: 'Dafni Rokka',
      rating: 5,
      date: 'Sep 2026',
      text: 'Quiet room…',
      aspects: { Location: 5, Value: 4 },
    },
  ],
})
```

## Props

| Prop      | Type       | Default   | Description                                      |
| --------- | ---------- | --------- | ------------------------------------------------ |
| `reviews` | `Review[]` | –         | `{ id, author, rating, date?, text, aspects? }`. |
| `label`   | `string`   | –         | What is reviewed.                                |
| `limit`   | `number`   | `3`       | Snippets before "Show all".                      |
| `locale`  | `string`   | `"en-GB"` | Formats scores.                                  |

## Notes

- The average uses `Rating` (read-only, half stars), and "Show all" is a secondary `Button`. Each histogram row is a toggle that narrows the snippets to that star; a status line says what is shown and "Show all ratings" clears it.
- Aspect scores are averaged from the reviews that rate them.
- Style: Tiles (see `@/lib/tiles`): the histogram and the aspect bars are solid, and each takes its colour from its value along the ramp (`--ramp-low`, `--ramp-mid`, `--ramp-high`), lowest to highest. The star row being pointed at, and the one that filters, turn to ink.
