# Sankey

Quantities flowing between stages, drawn as ribbons between solid nodes, each as wide as its value: visitors moving between pages, users moving from a channel to a plan.

## When to use

- Paths between pages or features, where the volume of each path matters as much as its order.
- Flows that lose people on the way: `showExits` draws what leaves a node without going on as a short stub that ends there, with its count.
- Not for one ordered path where each step is a subset of the one before; use `FunnelChart`. Not for a ranking of whole paths; use `BarList`.

## Usage

```js
const { Sankey } = window.Iris

h(Sankey, {
  nodes: [
    { id: '0:/', label: '/', column: 0 },
    { id: '1:/pricing', label: '/pricing', column: 1 },
    { id: '2:/signup', label: '/signup', column: 2 },
  ],
  links: [
    { source: '0:/', target: '1:/pricing', value: 1840 },
    { source: '1:/pricing', target: '2:/signup', value: 1120 },
  ],
  label: 'Paths between pages',
  unit: 'visitors',
})
```

## Props

| Prop          | Type                                                               | Default        | Description                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nodes`       | `{ id: string; label: string; column?: number; color?: string }[]` | required       | The stages. Without `column` a node goes one column right of the furthest node that links into it. The same page at two steps is two nodes.                                         |
| `links`       | `{ source: string; target: string; value: number }[]`              | required       | Flows between node ids. Links with no value, to an unknown node or to themselves are left out.                                                                                      |
| `label`       | `string`                                                           | required       | Names the chart for assistive technology.                                                                                                                                           |
| `unit`        | `string`                                                           | —              | What is counted, after each value.                                                                                                                                                  |
| `height`      | `number`                                                           | `360`          | Plot height in pixels; width follows the container.                                                                                                                                 |
| `showExits`   | `boolean`                                                          | `true`         | Draws what leaves each node without going on as a short neutral stub. Its count stands inside when it fits, and is always in the readout.                                           |
| `locale`      | `string`                                                           | `"en-US"`      | Language of the default number and percent formats.                                                                                                                                 |
| `formatValue` | `(value: number) => string`                                        | grouped number | Formats values in labels, readout and table.                                                                                                                                        |
| `labels`      | `Partial<SankeyLabels>`                                            | English        | Words for a link, a share, what left, the keyboard hint and the table headers.                                                                                                      |
| `surface`     | `'plain' \| 'flood'`                                               | `'plain'`      | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`   | `string`                                                           | —              | Merged onto the root.                                                                                                                                                               |

## Notes

- Layout: one scale for every column, so band widths compare across the whole chart. Nodes are placed toward the weighted middle of the nodes they link with, which keeps crossings few.
- Pointing at a node traces every path through it, upstream and downstream; pointing at a link reads its value and its share of the source. The rest steps back.
- Keyboard: one tab stop. Up and down move within a step, left and right follow the strongest link, Home and End go to the first and last node, Escape clears the readout. A hidden table lists every link.
- Motion: the flow sweeps in from the left the first time it is seen and nodes grow from their middle, column by column; new data morphs bands and nodes to their places. Reduced motion shows it at once.
- Style: Tiles (see `@/lib/tiles`): nodes are rounded tiles in the series colours, by their place in a column (or `color`), and names sit on chips of the surface. Ribbons cross, so at rest they are flat 40% mixes of their source's colour; a traced path goes full strength, cased in the surface colour, and the rest steps back.
- `surface: 'flood'` draws the flow in strengths of white on a card that takes the colour of the node or link being read, or of the average node at rest.
- Reads `--series-1…4`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--accent` and `--surface`.
