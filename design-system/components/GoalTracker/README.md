# GoalTracker

Goals for one period as solid tiles with their share in large numerals, read on any day with a single scrubber; a goal past its target turns orange.

## When to use

- Monthly or quarterly targets read together: pieces published, drafts approved, generations used.
- When "where were we on the 12th?" matters as much as today: the scrubber moves every bar and number through the period at once.
- Not for one reading against a range; use `Gauge` or `Meter`. Not for an allowance split by what uses it; use `UsageMeter`. Not for task progress; use `Progress` or `ProgressRing`.

## Usage

```js
const { GoalTracker } = window.Iris

h(GoalTracker, {
  label: 'Polaris goals, October 2026',
  days: 31,
  today: 20,
  dayLabel: (day) => day + 1 + ' Oct',
  goals: [
    { id: 'published', label: 'Pieces published', goal: 56, series: published }, // running totals per day
    { id: 'approved', label: 'Drafts approved', goal: 80, series: approved },
  ],
})
```

## Props

| Prop          | Type                                                       | Default               | Description                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `goals`       | `{ id; label; goal: number; series: number[]; format? }[]` | — (required)          | One bar per goal. `series` is the running total at the end of each day so far, oldest first.                                                                                              |
| `days`        | `number`                                                   | — (required)          | Days in the period; sets the scrubber's scale and the pace.                                                                                                                               |
| `today`       | `number`                                                   | — (required)          | Index of today; the scrubber reads from day 0 up to here.                                                                                                                                 |
| `label`       | `string`                                                   | — (required)          | Names the goals and the scrubber for assistive technology.                                                                                                                                |
| `dayLabel`    | `(day: number) => string`                                  | `"Day 1"`, `"Day 2"`… | Name for a day index, shown beside the scrubber.                                                                                                                                          |
| `onDayChange` | `(day: number \| null) => void`                            | —                     | The day being read, or `null` when the reading is back on today.                                                                                                                          |
| `surface`     | `'plain' \| 'flood'`                                       | `'plain'`             | `flood` makes the goals a card of their own, in the ramp colour of the progress being read, with the fills in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`   | `string`                                                   | —                     | Class on the root `section`.                                                                                                                                                              |

## Notes

- Each bar says where it stands in words: "on pace" or "ahead of pace" against the share of the period gone, or "9% over" once it breaks through. Orange is never the only sign.
- Scrubbing: hover or drag the track; letting go settles on the nearest day and the mouse leaving returns to today. While the reading is still moving, a goal at 100% holds and the bar stretches slightly, then gives way about a day and a half of progress later; once the reading settles it breaks through. Orange dots on the track mark the days goals were reached.
- Keyboard: the track is a slider. Left/Right step a day, Page Up/Down a week, Home goes to day one, End or Escape back to today. `aria-valuetext` reads the day and every goal.
- Style: Tiles (see `@/lib/tiles`): each fill is a solid block coloured by its progress along the ramp, on a `--hover` track; past the goal an orange one slides in over it. The row's text changes colour exactly where the fill ends. The goal you point at turns to ink.
- `surface: 'flood'` draws the fills in white on a card that takes the colour of the average progress on the day being read, or of the goal you point at; the other goals then step back.
- Motion: the bars fill from empty the first time they come into view, and the shares roll through `AnimatedCounter`. With reduced motion the bars show their values at once, never hold, and the scrubber jumps between days.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--hover`, `--hover-2`, `--accent`, `--orange`, `--on-status`, `--control-thumb`, `--surface`, `--ink` and `--ink-2`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
