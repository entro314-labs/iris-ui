# InsightCards

A paged "Insights N ‹ ›" carousel in which each page pairs a one-line agent finding with a live mini-chart and a follow-up prompt pill.

## When to use

- Surface a few proactive agent findings (a website losing visitors, a traffic spike, a device split) in a narrow side panel.
- Let people scrub a chart to inspect values without leaving the conversation.
- Not for a dashboard of many metrics at once — use `MetricCard`, `LineChart` or `StatsBand`. Not for a single streamed answer — use `StreamingText`.

## Usage

```js
const { InsightCards } = window.Iris

h(InsightCards) // the three built-in insight pages
h(InsightCards, { labels: { title: 'Signals' } })

// Custom pages bring their own chart component:
h(InsightCards, {
  pages: [
    {
      key: 'funnel',
      prose: 'Signups converted at 35 % this week.',
      Card: FunnelChart,
      pill: 'Where do visitors drop off?',
    },
  ],
})
```

## Props

| Prop      | Type                                                                     | Default                                                   | Description                                                                                                                     |
| --------- | ------------------------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `pages`   | `{ key: string; prose: ReactNode; Card: ComponentType; pill: string }[]` | Compare, Anomaly and Allocation pages (website analytics) | One entry per page. `prose` is the finding, `Card` is rendered with no props below it, and `pill` is the follow-up button text. |
| `labels`  | `Partial<{ title: string }>`                                             | `Insights`                                                | Heading before the page count.                                                                                                  |
| `variant` | `string`                                                                 | —                                                         | Accepted for gallery parity. It has no effect.                                                                                  |

## Notes

- The built-in chart cards (visitors for two websites, a pageview spike with Pageviews/Events tabs, visitors by device) are not exported. Custom `pages` must supply their own `Card` component.
- The charts draw in SVG in the Aurora style: each line glows over a fading area of its colour, dashed levels mark the latest values and the alert threshold, and the read point stands in a column of light. They follow the theme through CSS variables.
- Each chart is a `role="slider"`: hover or drag to scrub, or focus it and use the arrow keys, Page Up/Down, Home and End; Escape clears the reading. `aria-valuetext` reads the point and every visible series. The comparison's series chips are `aria-pressed` toggles and rescale the plot to what stays visible.
- Under reduced motion the lines appear without drawing in, and metric and series changes jump instead of morphing.
- The prev and next buttons wrap around and have `aria-label`s. The follow-up pill is a plain button with no callback.
- The component is at most 344px wide with a 408px minimum height, so pages don't change the layout.
- Reads `--surface`, `--inset`, `--field`, `--hover`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-strong`, `--red`, `--green`, `--orange` and `--accent`.
