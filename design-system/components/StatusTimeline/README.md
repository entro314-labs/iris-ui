# StatusTimeline

Ninety days of uptime bars per service, coloured by each day's status and marked where incidents happened, with a card per day for its uptime and incidents; each status is named in the legend.

## When to use

- A public status page, or the status section of a product's dashboard.
- Any record of daily health per service, where the shape of the last few months matters more than one number.
- Not for live metrics; use `LineChart` or `Sparkline`. Not for one incident's updates; use `Timeline`.

## Usage

```js
const { StatusTimeline } = window.Iris

h(StatusTimeline, {
  label: 'CapyDB status, last 90 days',
  services: [
    {
      name: 'Database cells',
      days: [
        { date: '2026-10-21', status: 'operational', uptime: 100 },
        {
          date: '2026-10-22',
          status: 'degraded',
          uptime: 99.4,
          incidents: [{ title: 'Slow wakes for some cells', status: 'resolved', minutes: 38 }],
        },
      ],
    },
  ],
})
```

## Props

| Prop       | Type              | Default            | Description                                      |
| ---------- | ----------------- | ------------------ | ------------------------------------------------ |
| `services` | `StatusService[]` | –                  | `{ name, days }`; days oldest first, usually 90. |
| `label`    | `string`          | `"Service status"` | Names the timeline.                              |
| `locale`   | `string`          | `"en-GB"`          | Formats dates and percentages.                   |

A day is `{ date, status, uptime?, incidents? }`; `status` is `operational`, `degraded`, `outage` or `none`, and an incident is `{ title, status, minutes? }` with `investigating`, `identified`, `monitoring` or `resolved`.

## Notes

- Each service row shows its overall uptime (rounded down, so a bad day never reads as 100 %) and today's status as a word beside its dot. Bars are green, orange or red by status, and a dot above a bar marks an incident; the legend names every colour and the dot.
- Pointing at or focusing a bar opens a card under the row with the date, status, uptime and incidents. The bars are one tab stop per row: ← → move by day, ↑ ↓ move between services, Home and End jump to the ends, Escape closes the card. Each bar is named with its date, status and incident count.
- No motion beyond a short hover fade, which reduced motion drops.
