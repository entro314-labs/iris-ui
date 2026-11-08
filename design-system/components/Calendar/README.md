# Calendar

A month grid with a gliding selection disc, sliding month strip, a year picker behind the month title, keyboard navigation and optional Today button.

## When to use

- Inline date selection where the calendar should stay visible (scheduling panels, booking sidebars).
- With `minDate`, `maxDate` and `disabledDates` for availability rules.
- In a form field, use `DatePicker`, which wraps this calendar in a popover.
- Not for showing events or records on their dates; use `EventCalendar`, a full-width month table that places items on days.

## Usage

```js
const { Calendar } = window.Iris
function ViewingDay() {
  const [date, setDate] = React.useState(new Date(2026, 9, 14))
  return h(Calendar, {
    value: date,
    onChange: setDate,
    showToday: true,
    disabledDates: (d) => d.getDay() === 0 || d.getDay() === 6,
  })
}
```

## Props

| Prop                    | Type                           | Default | Description                                                            |
| ----------------------- | ------------------------------ | ------- | ---------------------------------------------------------------------- |
| `value`                 | `Date`                         | –       | Selected day.                                                          |
| `onChange`              | `(date: Date) => void`         | –       | Called when a day is chosen.                                           |
| `month / onMonthChange` | `Date / (month: Date) => void` | –       | Control the visible month; uncontrolled it follows the value or today. |
| `minDate / maxDate`     | `Date`                         | –       | Bounds; days outside are disabled and month arrows stop.               |
| `disabledDates`         | `(date: Date) => boolean`      | –       | Extra blocked days, such as weekends.                                  |
| `locale`                | `string`                       | "en-US" | Month, weekday and aria-label formatting.                              |
| `showToday`             | `boolean`                      | false   | Adds a Today button that slides back and selects today when allowed.   |
| `weekStartsOn`          | `0 \| 1`                       | `0`     | First column of the week: Sunday or Monday. Home and End follow it.    |
| `className`             | `string`                       | –       | Extra class on the root section.                                       |

## Notes

- Days are `role="gridcell"` buttons with full-date `aria-label`s and a roving tab stop. Arrows move by day/week, Home/End to week edges, PageUp/PageDown by month (Shift for a year); keyboard moves skip blocked days.
- The month title is a button that swaps the days for a grid of years, from `minDate`'s year (else a century back) to `maxDate`'s (else ten years ahead), centred on the shown year. Arrows move by year and row, Enter picks it and keeps the month, Escape returns to the days. The picked month is kept inside `minDate` and `maxDate`.
- Every month shows six weeks so the height never changes. Month changes are announced in a polite live region.
- Without `value` or `month`, the first render waits for the client's today, so server and client markup agree. Reduced motion lands months and the disc in place.
- Width is `min(100%, 328px)`. Reads `--accent`, `--accent-ink`, `--on-accent`, `--ink`, `--ink-2`, `--ink-3`, `--hover`.
