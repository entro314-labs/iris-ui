# MiniCalendar

A strip of consecutive days for picking one, with dots for the days that have items, arrows that page and a selection that glides from day to day.

## When to use

- Picking a day close to now: a viewing slot, a desk booking, the day an agenda or feed shows.
- Above a list that changes with the day, with `marks` showing which days have something.
- Not for dates weeks or months away; use `DatePicker` or `Calendar`. Not for showing events on their dates; use `EventCalendar`.

## Usage

```js
const { MiniCalendar } = window.Iris;
function ViewingDay() {
  const [day, setDay] = React.useState(new Date());
  return h(MiniCalendar, {
    label: "Viewing day",
    value: day,
    onChange: setDay,
    minDate: new Date(),
    marks: (date) => viewingsOn(date).length,
  });
}
```

## Props

| Prop                           | Type                      | Default              | Description                                                                    |
| ------------------------------ | ------------------------- | -------------------- | ------------------------------------------------------------------------------ |
| `value / defaultValue`         | `Date`                    | –                    | The selected day, controlled or initial.                                       |
| `onChange`                     | `(date: Date) => void`    | –                    | Called when a day is picked.                                                   |
| `startDate / defaultStartDate` | `Date`                    | selected, else today | The first day shown, controlled or initial.                                    |
| `onStartDateChange`            | `(date: Date) => void`    | –                    | Called when the strip pages.                                                   |
| `days`                         | `number`                  | `7`                  | How many days the strip shows; the arrows and Page Up/Down move by this many.  |
| `minDate / maxDate`            | `Date`                    | –                    | Days outside are disabled and the arrow toward them turns off at the bound.    |
| `disabledDates`                | `(date: Date) => boolean` | –                    | Disables single days, such as weekends.                                        |
| `marks`                        | `(date: Date) => number`  | –                    | Items on a day: one to three dots under the number, and the count in its name. |
| `locale`                       | `string`                  | `"en-US"`            | Weekday names and the accessible date.                                         |
| `label`                        | `string`                  | `"Choose a day"`     | Accessible name of the strip.                                                  |

## Notes

- Keyboard: one tab stop. ← and → move a day and page at the edges, Home and End go to the ends of the strip, Page Up and Page Down page, Enter or Space picks. Disabled days are skipped.
- Each day is a toggle button (`aria-pressed`) named by its full date; today has `aria-current="date"`.
- Without `value`, `startDate` or `defaultStartDate` the strip waits for the client's date, so server and client markup agree.
- Motion: the selection glides on the `morph` spring and pages slide in from the side they come from; reduced motion swaps both in place.
