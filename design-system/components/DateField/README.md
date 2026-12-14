# DateField

A date typed into day, month and year parts in the locale's order, with a label, description and error.

## When to use

- Dates people know without looking at a calendar: a date of birth, a contract or lease date, an invoice date copied from paper.
- When picking from a month grid is slower than typing, such as dates years away.
- To type a date and also offer a calendar, use `DatePicker` with `typed`. For a start and end date, use `DateRangePicker`.

## Usage

`disabledDates` accepts a date predicate. Matching complete dates remain editable, reach `onChange` and are marked invalid.

```js
const { DateField } = window.Iris
function Birthday() {
  const [date, setDate] = React.useState()
  return h(DateField, {
    label: 'Date of birth',
    value: date,
    onChange: setDate,
    locale: 'en-GB',
    maxDate: new Date(),
  })
}
```

`DateInput` is the field without its label and messages, for composing your own (`DatePicker` uses it). Name it with `aria-labelledby`.

## Props

| Prop                | Type                                | Default   | Description                                                                                                                                                   |
| ------------------- | ----------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `string`                            | required  | Visible label; names the group of parts.                                                                                                                      |
| `value`             | `Date`                              | –         | The date shown. A new value replaces the parts.                                                                                                               |
| `onChange`          | `(date: Date \| undefined) => void` | –         | Called once every part is filled, and with `undefined` when a whole date loses a part.                                                                        |
| `locale`            | `string`                            | `"en-US"` | Sets the order of the parts, the separators between them and the spoken month names.                                                                          |
| `labels`            | `Partial<DateInputLabels>`          | English   | `day`, `month`, `year` (the parts' names), `dayPlaceholder`, `monthPlaceholder`, `yearPlaceholder` (`dd`, `mm`, `yyyy`) and `empty` (read for an empty part). |
| `minDate / maxDate` | `Date`                              | –         | A whole date outside them marks the field invalid. It is still passed to `onChange`.                                                                          |
| `description`       | `string`                            | –         | Helper copy under the field.                                                                                                                                  |
| `error`             | `string`                            | –         | Error copy under the field, announced as an alert; also marks the field invalid.                                                                              |
| `invalid`           | `boolean`                           | –         | Marks the field invalid without a message.                                                                                                                    |
| `disabled`          | `boolean`                           | –         | Takes every part out of use.                                                                                                                                  |
| `name`              | `string`                            | –         | Submits the date as `yyyy-mm-dd` with a form; empty until the date is whole.                                                                                  |
| `endContent`        | `ReactNode`                         | –         | Content at the end of the field, such as a button.                                                                                                            |
| `id / className`    | `string`                            | –         | `id` goes on the field, `className` on the root.                                                                                                              |

## Notes

- Each part is a `spinbutton` with its name, range and value text ("November" for the month). Up and Down step a part and wrap days and months; Left and Right move between parts.
- Digits fill a part and move on once it is full: typing 4 in the day moves on at once, 1 waits for a second digit. Backspace clears a digit, then moves back a part. `/`, `-`, `.` or the locale's separator also moves on.
- Parts are text inputs with a numeric keyboard, so touch screens type into them too.
- The days in a month follow the month and year typed so far: 31 becomes 30 when the month changes to November.
- Placeholders are `dd`, `mm` and `yyyy` unless `labels` gives others; the order of the parts follows the locale. `locale` does not translate the part names, so pass `labels` with it for another language. `DateInput` takes the same `labels`.
- The year is taken as typed, like a native date field: `26` is the year 26, not 2026. Type four digits.
- Reads `--surface`, `--line-strong`, `--ink`, `--ink-3`, `--accent`, `--accent-ink`, `--red`, `--radius-control`.
