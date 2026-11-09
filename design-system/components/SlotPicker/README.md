# SlotPicker

Booking a meeting on a day rail: pick a length and a day, press a free gap to place the meeting, drag it and it hops over what is already booked, then confirm.

## When to use

- Letting someone book time with a person whose calendar you know: a check-in, a viewing, a walkthrough, with a few lengths to choose from.
- When seeing the shape of the day (what is taken, how much is free) helps the choice more than a list of times.
- Not for finding a time across several people's time zones; use `TimezonePlanner`. Not for nights or stays; use `AvailabilityCalendar`. Not for moving existing events around a week; use `EventCalendar`. For a bare time of day, use `TimePicker`.

## Usage

```js
const { SlotPicker } = window.Iris
const at = (h, m = 0) => h * 60 + m

h(SlotPicker, {
  label: 'Relocation check-in, Lisbon to Athens',
  host: { name: 'Ana Ferreira', city: 'Lisbon', offset: -120 },
  days: [
    {
      date: '2026-11-16',
      open: [at(11), at(19)],
      busy: [
        [at(11), at(12)],
        [at(14), at(15, 30)],
      ],
    },
    { date: '2026-11-17', open: [at(11), at(19)], busy: [[at(13), at(14)]] },
  ],
  timeZoneLabel: 'Athens time (EET)',
  onBook: ({ date, start, minutes }) => console.log(date, start, minutes),
})
```

## Props

| Prop            | Type                                                                   | Default        | Description                                                                                                                   |
| --------------- | ---------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `label`         | `string`                                                               | required       | Visible heading: what the meeting is. It also names the day group and the placed meeting.                                     |
| `days`          | `{ date: string; open: [number, number]; busy: [number, number][] }[]` | required       | The bookable days in order. `date` is `YYYY-MM-DD`; `open` and `busy` are minutes after midnight on the guest's clock.        |
| `host`          | `{ name: string; city?: string; offset?: number }`                     | —              | Who is being booked, shown with an avatar. `offset` is their clock minus yours in minutes; their time then shows under yours. |
| `durations`     | `number[]`                                                             | `[30, 60, 90]` | Meeting lengths offered, in minutes.                                                                                          |
| `timeZoneLabel` | `string`                                                               | —              | Your time zone in words, shown under the rail.                                                                                |
| `onBook`        | `({ date: string; start: number; minutes: number }) => void`           | —              | Runs on Confirm with the day, the start in minutes after midnight and the length.                                             |
| `locale`        | `string`                                                               | `'en-GB'`      | Locale for weekday and month names. Times are always 24-hour.                                                                 |
| `className`     | `string`                                                               | —              | Extra classes on the card. It is at most 384px wide.                                                                          |

## Notes

- Meetings start on the quarter hour and only where the whole length fits. A day with no room for the chosen length says Full and cannot be picked. A new length grows the meeting in place and moves it to the nearest gap only when it no longer fits; if the day has no room left, the first day with room is picked instead. A new day clears the meeting.
- Keyboard: the lengths are a `SegmentedControl`. The days are a radio group: arrows move to the next day with room, skipping full ones, and Home and End go to the first and last. Before anything is placed, the rail is a button: Enter or Space places the meeting in the first free gap and focuses it. The placed meeting is a vertical `role="slider"` over the free starts: arrows move it gap to gap, Page Up and Page Down by four starts, Home and End to the first and last; its value is the time range. The summary under the rail is a polite live region.
- Taken time is hatched as well as tinted and labelled Busy, so it reads without colour; hours outside the day are hatched without a label. A hover shows a dashed preview of where a press would land.
- Motion: the meeting slides and resizes on the morph spring, the day highlight glides between days, and the summary and the Confirm label swap with a short rise. With reduced motion everything moves at once and the swaps only fade.
- Uses `Avatar`, `Button` and `SegmentedControl`. Reads `--surface`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-soft`, `--line-strong`, `--hover`, `--accent`, `--accent-tint`, `--accent-ink`, `--on-accent`, `--green` and `--on-status`.
