# DatePicker

A date field whose trigger opens a Calendar popover, with a rolling formatted value and a Clear footer. With `typed`, the date can also be typed into day, month and year parts.

## When to use

- Choosing one date inside a form: viewing dates, move-in dates, due dates.
- When the page has no room for an always-visible calendar.
- For an inline calendar use `Calendar`; for a start and end date use `DateRangePicker`.

## Usage

Typed dates matching `disabledDates` are marked invalid just like out-of-range dates. The draft still reaches `onChange` so the host can validate it before saving.

```js
const { DatePicker } = window.Iris
function MoveIn() {
  const [date, setDate] = React.useState()
  return h(DatePicker, {
    label: 'Move-in date',
    value: date,
    onChange: setDate,
    placeholder: 'Pick a move-in date',
    description: 'The minimum stay is 30 days.',
    minDate: new Date(),
    showToday: true,
  })
}
```

## Props

| Prop                                | Type                                      | Default                                                       | Description                                                                                                                                                                         |
| ----------------------------------- | ----------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                             | `string`                                  | required                                                      | Visible label; also names the calendar dialog.                                                                                                                                      |
| `value`                             | `Date`                                    | –                                                             | Selected date (controlled).                                                                                                                                                         |
| `onChange`                          | `(date: Date \| undefined) => void`       | –                                                             | Called on pick, and with `undefined` from Clear.                                                                                                                                    |
| `placeholder`                       | `string`                                  | "Select a date"                                               | Shown when empty.                                                                                                                                                                   |
| `description`                       | `string`                                  | –                                                             | Helper copy under the field.                                                                                                                                                        |
| `minDate / maxDate / disabledDates` | `Date / Date / (date: Date) => boolean`   | –                                                             | Passed to the calendar.                                                                                                                                                             |
| `locale / format`                   | `string / Intl.DateTimeFormatOptions`     | "en-US" / { month: "short", day: "numeric", year: "numeric" } | Value formatting.                                                                                                                                                                   |
| `showToday`                         | `boolean`                                 | –                                                             | Adds a Today button to the calendar header.                                                                                                                                         |
| `weekStartsOn`                      | `0 \| 1`                                  | `0`                                                           | First column of the calendar's week: Sunday or Monday.                                                                                                                              |
| `typed`                             | `boolean`                                 | `false`                                                       | The field becomes a `DateInput` (typed day, month and year parts in the locale's order) with the calendar on a button at its end. `format` and `placeholder` apply only without it. |
| `...props`                          | `ButtonHTMLAttributes<HTMLButtonElement>` | –                                                             | Forwarded to the trigger (id, disabled, className goes on the root).                                                                                                                |

## Notes

- The trigger has `aria-haspopup="dialog"`; ArrowDown, Enter or Space open it and focus moves to the selected or current day. Escape closes and returns focus to the trigger; tabbing out or a pointer down outside also closes it.
- With `typed`, the calendar button carries `aria-haspopup`, and a typed date moves the open calendar to its month. The popover aligns to the field's end, under the button.
- After a pick the popover waits about 300ms so the disc can land, then closes (instantly with reduced motion).
- The popover is absolutely positioned (not portalled), 320px wide; leave room below the field.
- Reads `--surface`, `--hover`, `--line`, `--line-strong`, `--ink-3`, `--shadow-floating`, `--radius-control`, `--radius-panel`, `--radius-button`, plus what `Button` reads (Clear).
