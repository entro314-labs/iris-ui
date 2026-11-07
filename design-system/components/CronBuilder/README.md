# CronBuilder

A schedule picker that keeps hourly, daily, weekly and monthly settings in step with a cron expression and lists the next runs in the viewer's time zone.

## When to use

- Backups, reports, digests and any job that runs on a schedule.
- When people may paste a cron expression or prefer to pick a time.
- Not for one date and time; use `DatePicker` and `TimePicker`.

## Usage

```js
const { CronBuilder } = window.Iris

h(CronBuilder, { label: 'Backup schedule', value: cron, onChange: setCron })
```

## Props

| Prop       | Type             | Default      | Description                     |
| ---------- | ---------------- | ------------ | ------------------------------- |
| `value`    | `string`         | –            | A five-field cron expression.   |
| `onChange` | `(cron) => void` | –            | Called with every valid change. |
| `label`    | `string`         | `"Schedule"` | The legend.                     |
| `runs`     | `number`         | `5`          | Upcoming runs listed.           |
| `locale`   | `string`         | `"en-GB"`    | Formats the runs.               |

`parseCron(expression)` and `nextRuns(expression, from, count)` are exported too.

## Notes

- Fields accept `*`, numbers, ranges `a-b`, lists `a,b` and steps `/n`; day of week 7 is Sunday. When both day of month and day of week are set, either matching is enough, as in cron.
- The visual settings and the expression stay in step: a simple expression fills the settings, anything else switches to Custom. An invalid expression is marked in red words and the last valid schedule stays.
- Runs are computed in the viewer's time zone, named above the list, and only after hydration, so the server never guesses the time.
