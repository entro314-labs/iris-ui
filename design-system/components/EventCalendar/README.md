# EventCalendar

A month grid that shows items on their dates, with prev, next and today controls, a “+N more” fold for busy days and a count of undated items; week and day views set timed items on an hour scale, an agenda lists the month by day, and items can be dragged or moved with the arrow keys.

## When to use

- To see when things happen across a month: launches, meetings, decisions, due dates, bookings.
- With `views`, to see a week or a day by the hour: meetings, viewings, slots.
- As the calendar view of a list people also see as a table or board (see the `CollectionViews` block).
- Not for picking a date: `Calendar` (inline) and `DatePicker` (in a field) select one day; `EventCalendar` only shows items on days. For a sequence of events with detail, use `Timeline`.

## Usage

```js
const { EventCalendar } = window.Iris

h(EventCalendar, {
  label: 'notdocs launches and meetings',
  items: [
    { id: 'e1', date: '2026-10-20', title: 'Release 1.6.0', tone: 'green' },
    { id: 'e2', date: '2026-10-21', title: 'Weekly sync', tone: 'accent' },
    { id: 'e3', title: 'Retro for 1.6.0' }, // no date: counted under the grid
  ],
})
```

## Props

| Prop                                    | Type                                          | Default          | Description                                                                                             |
| --------------------------------------- | --------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------- |
| `items`                                 | `{ id, date?, title, tone?, start?, end? }[]` | required         | `date` is `YYYY-MM-DD`; an item without a valid date is counted under the grid. Extra fields are kept.  |
| `renderItem`                            | `(item) => ReactNode`                         | —                | Draws an item inside its day in place of the tinted chip.                                               |
| `maxPerDay`                             | `number`                                      | `3`              | Items a day shows before the rest fold behind “+N more”, a button that expands the day.                 |
| `defaultMonth`                          | `string`                                      | —                | Month to open on, `YYYY-MM`. By default today's month when it holds an item, else the busiest month.    |
| `onMonthChange`                         | `(month: string) => void`                     | —                | Called with `YYYY-MM` after the person changes month.                                                   |
| `views`                                 | `("month" \| "week" \| "day" \| "agenda")[]`  | `["month"]`      | The views offered; with more than one, a segmented switch sits in the header.                           |
| `view` / `defaultView` / `onViewChange` | `"month" \| "week" \| "day" \| "agenda"`      | first of `views` | The view shown, controlled or initial.                                                                  |
| `hours`                                 | `[number, number]`                            | `[8, 20]`        | The hours the week and day views show, on a 24-hour clock.                                              |
| `onItemChange`                          | `(item, { date, start?, end? }) => void`      | —                | Makes items movable by drag and by arrow keys. Items stay controlled: apply the change to `items` here. |
| `label`                                 | `string`                                      | `"Calendar"`     | Names the calendar and its table for assistive technology.                                              |
| `locale`                                | `string`                                      | `"en-GB"`        | Locale of the month and weekday names. Weeks start on Monday.                                           |
| `className`                             | `string`                                      | —                | Extra classes on the calendar.                                                                          |

## Notes

- Accessibility: the grid is a real `<table>` with a caption and a `<th scope="col">` per weekday (full names in `abbr`). Today's cell has `aria-current="date"`. “+N more” is a button with `aria-expanded`. A polite live region names the month after prev, next or Today.
- Today comes from the viewer's clock after hydration, so server markup never depends on the server's date; until then the calendar opens on the busiest month.
- Motion: a new month slides in a little from the side it came from; with reduced motion it simply changes.
- Week and day: `start` and `end` (`HH:MM`) place an item on the hour scale; an item without `start` sits in the "All day" row, and one without `end` lasts 30 minutes. Items that overlap split the column side by side. A short item shows its title and start; the full span is in its tooltip. Today carries an accent line at the current time, read after hydration and once a minute. Each day is a `section` named by its full date, with its items in order.
- Agenda: the month's days that hold items, each with its items in time order, all-day first, and the times beside them. It steps by month like the month view; a month with nothing says so in one line.
- Moving (with `onItemChange`): each item becomes a button. Drag it onto another day in the month view, onto the all-day row (which clears its times), or onto an hour column, where it snaps to 15 minutes and keeps its length; the target tints while you drag. With the keyboard, ← → move a day, ↑ ↓ move 15 minutes for a timed item or a week for an all-day one. A polite status names the new slot, focus stays on the item, and the view follows it out of the shown range. Content from `renderItem` sits inside that button, so it must not hold links or buttons of its own.
- Prev and next step by the view's unit (month, week or day) and are named for it; moving a week or a day into another month keeps the month view in step.
- Item tones are a cue only; the title says what an item is. Pair them with a legend when the tones mean kinds.
- Reads `--surface`, `--inset`, `--line`, `--line-soft`, `--accent`, `--on-accent` and the tone colours and tints.
