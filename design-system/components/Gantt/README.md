# Gantt

Tasks as bars over days, weeks or months beside a list of their names, with groups, progress, today and dated markers; bars move by drag or arrow keys and resize from either end.

## When to use

- Planning work that has a start and an end: a launch plan, a relocation timeline, a renovation schedule.
- When overlaps and order matter more than the details of each task.
- Not for events on single dates; use `EventCalendar` or `Timeline`. For milestones on a ruler, use `Timescale`. For work by status rather than date, use `KanbanBoard`.

## Usage

```js
const { Gantt } = window.Iris;

h(Gantt, {
  label: "Changelog launch plan",
  scale: "week",
  tasks: [
    {
      id: "login",
      name: "Add login",
      group: "Build",
      start: new Date(2026, 9, 18),
      end: new Date(2026, 9, 31),
      progress: 0.45,
    },
    {
      id: "launch",
      name: "Changelog launch",
      group: "Launch",
      start: new Date(2026, 10, 10),
      end: new Date(2026, 10, 14),
      tone: "red",
    },
  ],
  markers: [{ id: "freeze", date: new Date(2026, 10, 7), label: "Code freeze" }],
  onTaskChange: (id, { start, end }) => save(id, start, end),
});
```

## Props

| Prop           | Type                                          | Default      | Description                                                                             |
| -------------- | --------------------------------------------- | ------------ | --------------------------------------------------------------------------------------- |
| `tasks`        | `GanttTask[]`                                 | –            | `{ id, name, start, end, group?, tone?, progress? }`. `end` is the last day, inclusive. |
| `markers`      | `{ id: string; date: Date; label: string }[]` | `[]`         | Dashed lines with a label, such as a code freeze.                                       |
| `scale`        | `"day" \| "week" \| "month"`                  | `"week"`     | Column unit: 36, 14 or 4px per day.                                                     |
| `onTaskChange` | `(id, { start, end }) => void`                | –            | Called after a move or resize. Without it the bars are read-only.                       |
| `label`        | `string`                                      | `"Timeline"` | Accessible name of the chart.                                                           |
| `locale`       | `string`                                      | `"en-GB"`    | Header and date formats.                                                                |

`tone` is `"accent" | "green" | "orange" | "red" | "neutral"`; `progress` (0–1) draws a deeper fill from the bar's start. Tasks with a `group` sit under its heading, in the order groups first appear.

## Notes

- Opens scrolled to today (or the earliest bar when today is outside the plan). Weekends are shaded in the day scale; today is a line with a dot in the header.
- Editing: drag a bar to move it, drag either end to resize; days snap and a tooltip shows the dates while dragging. Each bar is a focusable button: ← and → move it a day, Shift with them changes its end, and the new dates are announced.
- The list of names scrolls the timeline to a task's bar; hovering either highlights the row in both. Below 560px the list hides and bars carry their names.
- Dates are whole days, so daylight-saving changes never change a bar's length. Edits show at once; a new `tasks` array from the parent replaces them. The window only grows as tasks move past its edges, keeping the view still, and starts afresh when `scale` changes.
- Bars grow in with a short stagger on the `smooth` spring; reduced motion shows them in place.
