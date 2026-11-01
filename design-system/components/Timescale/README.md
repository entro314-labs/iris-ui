# Timescale

A ruler-style timeline: a dashed rail with a tick per milestone, short labels on the ticks and room for an entry under the ones that need it.

## When to use

- Release histories, roadmaps and project milestones where the spacing of the points matters as much as their content.
- Horizontal across a wide section (it scrolls sideways with faded edges), or vertical down a narrow column.
- Not for an activity feed grouped by day; use `Timeline`. Not for version diffs; use `VersionHistory`.

## Usage

```js
const {
  Timescale,
  TimescaleHeader,
  TimescaleViewport,
  TimescaleTrack,
  TimescaleRail,
  TimescaleItem,
  TimescaleTick,
  TimescaleMarker,
  TimescaleDate,
  TimescaleContent,
} = window.Iris;

h(
  Timescale,
  { orientation: "horizontal" },
  h(TimescaleHeader, null, h(TimescaleMarker, null, "Version"), h(TimescaleDate, null, "Released")),
  h(
    TimescaleViewport,
    null,
    h(
      TimescaleTrack,
      null,
      h(TimescaleRail),
      h(
        TimescaleItem,
        null,
        h(TimescaleTick),
        h(TimescaleMarker, null, "1.5.0"),
        h(TimescaleDate, null, "30 Sep 2026"),
        h(TimescaleContent, null, "Print preview"),
      ),
    ),
  ),
);
```

## Parts

| Part                   | What it is                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `Timescale`            | The root. `orientation`: `"horizontal"` (default) or `"vertical"`.                                   |
| `TimescaleHeader`      | Names the marker and date columns; pinned at the left when horizontal. Hidden from screen readers.   |
| `TimescaleViewport`    | The sideways-scrolling area of a horizontal timescale, with faded edges. Leave it out when vertical. |
| `TimescaleTrack`       | Holds the rail and the items.                                                                        |
| `TimescaleRail`        | The dashed line.                                                                                     |
| `TimescaleItem`        | One point; it widens to hold `TimescaleContent`.                                                     |
| `TimescaleTick`        | The tick on the rail.                                                                                |
| `TimescaleMarker`      | The point's short label, such as a version or a quarter.                                             |
| `TimescaleDate`        | When it happened.                                                                                    |
| `TimescaleContent`     | What happened.                                                                                       |
| `TimescaleIntroScroll` | Wrap a horizontal timescale to sweep it to the latest point once mounted.                            |

## Notes

- Set `--timescale-bg` on a parent to the surface behind the timescale (the page colour by default), so the pinned header fades into it. `--timescale-rail` moves the rail.
- The intro sweep uses native smooth scrolling and stops if the reader scrolls; with reduced motion it lands at the end at once.
