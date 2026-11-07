# AvailabilityCalendar

Months of nights that are available, booked or pending, each with its price, for choosing a stay: check-in, then check-out, never across a taken night, with the total underneath.

## When to use

- Booking a room, a temporary flat or a desk by the night or the day, where the price and the gaps matter.
- Showing a listing's availability inline on its page.
- Not for choosing any two dates; use `DateRangePicker`. Not for events on days; use `EventCalendar`.

## Usage

```js
const { AvailabilityCalendar } = window.Iris

h(AvailabilityCalendar, {
  label: 'Temporary housing in Athens',
  price: 70,
  nights: {
    '2026-11-17': { status: 'booked' },
    '2026-11-26': { status: 'pending' },
    '2026-12-05': { status: 'available', price: 80 },
  },
  value: stay,
  onChange: setStay,
})
```

## Props

| Prop                     | Type                                 | Default          | Description                                                                                              |
| ------------------------ | ------------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------- |
| `nights`                 | `Record<string, { status, price? }>` | `{}`             | Nights by `YYYY-MM-DD`; `status` is `available`, `booked` or `pending`. A night not listed is available. |
| `price` / `currency`     | `number` / `string`                  | – / `"EUR"`      | The price of a night not listed, and its currency.                                                       |
| `value` / `defaultValue` | `{ checkIn, checkOut } \| null`      | `null`           | The stay: the first night and the morning of leaving.                                                    |
| `onChange`               | `(stay \| null) => void`             | –                | Called when a stay is chosen or cleared.                                                                 |
| `minNights`              | `number`                             | `1`              | The shortest stay.                                                                                       |
| `months`                 | `1 \| 2`                             | `2`              | Months side by side.                                                                                     |
| `defaultMonth`           | `string`                             | the stay's month | First month shown, `YYYY-MM`.                                                                            |
| `label` / `locale`       | `string`                             | – / `"en-GB"`    | Names the calendar; formats prices and dates.                                                            |

## Notes

- Choosing: the first click sets check-in on a free night, and the range follows the pointer; the second click sets check-out when every night between is free and the stay is at least `minNights`. Otherwise that click starts a new stay. The check-out morning can fall on a booked night, since the stay ends before it. Escape drops a check-in waiting for its check-out.
- Booked nights are hatched with the system stripe and struck through; pending nights show "held". A legend names all three, so the states never rest on colour alone. Past days are disabled.
- Keyboard: one day is the tab stop; arrows move by day and week and turn the months when they run off the edge. Each day is named with its date, price and state, and the line under the grid is a status that reads the stay and its total.
- Built on `EventCalendar`'s month grid helpers, so weeks start on Monday as they do there.
