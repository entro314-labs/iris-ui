# ChoroplethMap

A world map that tints each country by one measure, such as visitors by country, with zoom, drag to pan and a readout that follows the pointer.

## When to use

- A measure by country where the geography matters: where visitors, signups or customers are.
- Pair it with a ranked list (`BreakdownCard`, `BarList`) when people also need exact order; the map shows the spread, the list the ranking.
- Not for prices or places at a street level; use `MapPins` over your own map tiles.

## Usage

```js
const { ChoroplethMap } = window.Iris

h(ChoroplethMap, {
  data: [
    { id: 'GR', value: 4210 },
    { id: 'DE', value: 3480 },
    { id: 'US', value: 2960 },
  ],
  label: 'Visitors by country, last 7 days',
  unit: 'visitors',
})
```

## Props

| Prop          | Type                                                      | Default              | Description                                                                                                              |
| ------------- | --------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `data`        | `{ id: string; value: number }[]`                         | required             | One value per country, keyed by ISO 3166-1 alpha-2 code. Countries left out stay untinted.                               |
| `label`       | `string`                                                  | required             | Names the map for assistive technology and captions the hidden table.                                                    |
| `unit`        | `string`                                                  | —                    | Unit after each value.                                                                                                   |
| `locale`      | `string`                                                  | `"en-US"`            | Language of country names (from the browser's own list) and of the default number format.                                |
| `formatValue` | `(value: number) => string`                               | grouped number       | Formats values in the readout, legend and table.                                                                         |
| `domain`      | `[number, number]`                                        | `[0, largest value]` | The values at the two ends of the color ramp.                                                                            |
| `legend`      | `boolean`                                                 | `true`               | The ramp from the low end to the high end under the map.                                                                 |
| `dataTable`   | `boolean`                                                 | `true`               | The visually hidden table of every country. Turn it off only when the page shows the same numbers in a table of its own. |
| `labels`      | `{ zoomIn?, zoomOut?, reset?, keys?, noData?, country? }` | English              | Words for the zoom buttons, the keyboard hint, a country without data and the table header.                              |
| `className`   | `string`                                                  | —                    | Merged onto the root.                                                                                                    |

## Notes

- The world ships as path data inside the component (about 74 KiB, 26 KiB compressed): no fetch, no projection code. Countries too small to draw at this scale (most island states) still appear in the hidden table.
- Keyboard: the map takes one tab stop. Arrow keys read the countries with data from the largest value down, Home and End jump to the ends, + and − zoom, Escape leaves the readout. A zoomed map pans to the country read.
- Zoom with the buttons in the lower left (up to 8×); drag to pan once zoomed. Outlines stay hairline at every zoom.
- Motion: countries take their tint in a sweep from west to east the first time the map is seen, and recolor when values change; the viewBox springs between zoom levels. Reduced motion jumps.
- Style: Aurora (see `@/lib/aurora`): countries with data glow softly in the accent over the sea and the empty land around them (never over a lit neighbour), and light falls on each from above, the more the higher its value. The country read out takes a halo of light under its outline, and a faint wash of the accent lights the map from below. The blur thins as the map zooms, so the glow keeps its size on screen. The ramp itself is unchanged; the glow is subtle in light mode and stronger in dark.
- Reads `--accent`, `--ink`, `--surface`, `--line`, `--hover` and the `--tooltip-*` colors.
