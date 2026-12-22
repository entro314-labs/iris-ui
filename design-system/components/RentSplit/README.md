# RentSplit

Splits a shared bill between flatmates equally, by room size or by typed amounts, with shares that add up to the cent and what is left to assign.

## When to use

- Shared flats and coliving: rent, utilities and one-off costs.
- Any bill split among a few people where fairness depends on a measure such as room size.
- Not for an invoice's line items; use a table.

## Usage

```js
const { RentSplit } = window.Iris

h(RentSplit, {
  label: 'Electricity, October',
  total: 186.4,
  defaultMode: 'size',
  people: [
    { id: 'dafni', name: 'Dafni Rokka', roomSize: 14 },
    { id: 'ana', name: 'Ana Ferreira', roomSize: 13 },
  ],
  onChange: (shares, mode) => save(shares),
})
```

## Props

| Prop                  | Type                            | Default             | Description                             |
| --------------------- | ------------------------------- | ------------------- | --------------------------------------- |
| `label`               | `string`                        | –                   | What is split.                          |
| `total`               | `number`                        | –                   | The bill.                               |
| `people`              | `{ id, name, roomSize? }[]`     | –                   | Room sizes in m² enable the size split. |
| `defaultMode`         | `"equal" \| "size" \| "custom"` | `"equal"`           | The split on first render.              |
| `onChange`            | `(shares, mode) => void`        | –                   | Each person's share by id.              |
| `currency` / `locale` | `string`                        | `"EUR"` / `"en-GB"` | Formats money.                          |

`splitCents(total, weights)` is exported: it rounds each share down to the cent and gives the leftover cents to the largest remainders, so shares always add up exactly.

## Notes

- Custom starts from the split on screen. Under the rows a status says the shares add up, or how much is left to assign or over, in orange words.
- Each row shows the share as a solid bar of the total, in that person's series colour (`--series-1` to `--series-4`, in order).
