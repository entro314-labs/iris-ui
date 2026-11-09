# TimezonePlanner

A 24-hour dial for finding a meeting time across time zones: one ring per person split into working hours, evening and night, and the meeting as a wedge you drag round the rings.

## When to use

- Picking a time for a call between people in different cities, where who is still at work matters more than the exact date.
- Beside a booking or invite form, with `onChange` filling in its start and end.
- Not for booking into someone's free slots on a calendar; use `SlotPicker`. Not for a time of day on its own; use `TimePicker`. Not for showing meetings across a week; use `EventCalendar`.

## Usage

```js
const { TimezonePlanner } = window.Iris

h(TimezonePlanner, {
  label: 'Relocation kickoff',
  people: [
    { id: 'katerina', name: 'Katerina Vlachou', city: 'Athens', timeZone: 'Europe/Athens' },
    { id: 'clara', name: 'Clara Weiss', city: 'Berlin', timeZone: 'Europe/Berlin' },
    { id: 'ana', name: 'Ana Ferreira', city: 'Lisbon', timeZone: 'Europe/Lisbon', workStart: 10, workEnd: 18 },
  ],
  defaultStart: 9 * 60,
  onChange: (slot) => console.log(slot.start, slot.end, slot.available),
})
```

## Props

| Prop              | Type                                                              | Default   | Description                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`           | `string`                                                          | required  | Visible heading; also names the time control.                                                                                                                     |
| `people`          | `{ id; name; city; timeZone; workStart?; workEnd? }[]`            | required  | The people meeting. The first is you: the dial runs on your clock. Working hours default to 9–18.                                                                 |
| `date`            | `Date`                                                            | today     | The day to plan. Offsets are read for that day, so daylight saving is right.                                                                                      |
| `defaultStart`    | `number`                                                          | `540`     | Start in minutes after midnight on the first person's clock.                                                                                                      |
| `defaultDuration` | `number`                                                          | `60`      | Length in minutes, 30 to 480, in quarter hours.                                                                                                                   |
| `onChange`        | `(slot: { start: Date; end: Date; available: string[] }) => void` | —         | Runs when the meeting settles: after a drag, a key press or "Find best time". `available` lists the ids of people inside their working day for the whole meeting. |
| `locale`          | `string`                                                          | `'en-GB'` | Locale for the day and weekday names. Times are always 24-hour.                                                                                                   |
| `className`       | `string`                                                          | —         | Extra classes on the card. It is at most 672px wide.                                                                                                              |

## Notes

- Pointer: drag the wedge to move the meeting (a fling coasts on and settles on the quarter hour), drag either edge to change its length, or press anywhere on a ring to bring the meeting there. Hovering a ring or a row dims the other people.
- Keyboard: the readout in the middle of the dial is a `role="slider"` named by the heading. Arrows move the meeting 15 minutes (Shift for an hour), Page Up and Page Down an hour, Home and End to the first and last quarter hour of the day, and `-` and `+` shorten and lengthen it. The spoken value says the range, your city and how many people are in working hours. The rows carry each person's local range and status as text; the count under the dial is a polite live region.
- Status is never colour alone: each row says Working, Early, Late or Asleep beside its dot, and the wedge turns green only when the count says everyone is in.
- Offsets and "now" come from `Intl.DateTimeFormat` and wait for the browser, so server and client markup match; the rings fade in once they are known. The accent hand marks the current time when the planned day is today. A weekday leads someone's local range when their day is not yours.
- Motion: the wedge glides on the smooth spring and the digits roll. With reduced motion the wedge jumps, flings do not coast and the rings appear without a fade.
- Lays out side by side from a 512px container and stacks below it. Reads `--surface`, `--ink`, `--ink-2`, `--ink-3`, `--line-soft`, `--line-strong`, `--hover`, `--hover-2`, `--green` and `--accent`.
