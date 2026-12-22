# Treemap

A squarified treemap of a hierarchy: click a tile to drill in and the children grow to fill the view, with a breadcrumb back and an optional shading measure.

## When to use

- Part-to-whole across a hierarchy with many leaves, when sizes matter more than exact comparisons: revenue by region and country, storage by workspace and folder, spend by team and service.
- Adding a second magnitude (growth, margin) as colour with `colorLabel`; without it, each top-level branch has its own series colour, and a flat list is coloured by size.
- Not for a flat list of a few parts; use `DonutChart` or `WaffleChart`. Not for precise comparisons; use `BarChart`.

## Usage

```js
const { Treemap } = window.Iris

const data = {
  id: 'gr',
  label: 'Greece',
  children: [
    {
      id: 'attica',
      label: 'Attica',
      children: [
        { id: 'kypseli', label: 'Kypseli', value: 241, color: 390 },
        { id: 'pangrati', label: 'Pangrati', value: 212, color: 420 },
      ],
    },
    { id: 'crete', label: 'Crete', children: [{ id: 'heraklion', label: 'Heraklion', value: 164, color: 360 }] },
  ],
}

h(Treemap, {
  data,
  label: 'MyRoomie listings by area',
  colorLabel: 'Median rent',
  formatColor: (v) => '€' + v + '/month',
})
```

## Props

| Prop                                       | Type                                                       | Default                                        | Description                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | ---------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`                                     | `TreemapNode` (`{ id; label; value?; color?; children? }`) | required                                       | The root; its label is the first breadcrumb. A branch's size is the sum of its children.                                                                                                                                                                                                                               |
| `label`                                    | `string`                                                   | required                                       | Names the whole for assistive technology.                                                                                                                                                                                                                                                                              |
| `formatValue`                              | `(value: number) => string`                                | grouped number, 1 decimal at most, in `locale` | Sizes on tiles, the total and the tooltip.                                                                                                                                                                                                                                                                             |
| `colorLabel`                               | `string`                                                   | —                                              | Names the shading measure. Tiles then take the ramp's colour for it, in five steps, with a scale below. Leave it out to colour by group, or by size in a flat list.                                                                                                                                                    |
| `formatColor`                              | `(value: number) => string`                                | —                                              | Formats the shading measure.                                                                                                                                                                                                                                                                                           |
| `colorDomain`                              | `[number, number]`                                         | range of the leaves                            | Range of the shading measure.                                                                                                                                                                                                                                                                                          |
| `focus` / `defaultFocus` / `onFocusChange` | `string` / callback                                        | root                                           | Id of the node that fills the view.                                                                                                                                                                                                                                                                                    |
| `selected` / `onSelect`                    | `string` / `(id: string) => void`                          | —                                              | A leaf tile (nothing to zoom into) can be chosen by pointer or Enter; `onSelect` gets its id, and the tile whose id is `selected` is ringed in the accent. Use it to cross-filter another view.                                                                                                                        |
| `height`                                   | `number`                                                   | `420`                                          | Tile area height in px.                                                                                                                                                                                                                                                                                                |
| `emptyLabel`                               | `string`                                                   | `"No data yet"`                                | Shown when every value is zero.                                                                                                                                                                                                                                                                                        |
| `locale`                                   | `string`                                                   | `"en-US"`                                      | Locale of the default value format and of every percentage.                                                                                                                                                                                                                                                            |
| `labels`                                   | `Partial<TreemapLabels>`                                   | English                                        | `path(label)` (the breadcrumb's name), `keys(selectable)` (key help read with the tiles), `roleDescription` ("treemap"), `share(percent, parent)` ("12% of Europe", tooltip and announcements), `selected` (added to a chosen tile's announcement), and the hidden table's `columnPath`, `columnValue`, `columnShare`. |
| `surface`                                  | `'plain' \| 'flood'`                                       | `'plain'`                                      | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`.                                                                                                                                    |
| `className`                                | `string`                                                   | —                                              | Class on the root `figure`.                                                                                                                                                                                                                                                                                            |
| `ref`                                      | `Ref<HTMLElement>`                                         | —                                              | Forwarded to the root `figure`.                                                                                                                                                                                                                                                                                        |

## Notes

- Keyboard: arrow keys move to the nearest tile in that direction, Home/End go to the first or last tile, Enter/Space zooms in (or, on a leaf with `onSelect`, chooses it), Escape/Backspace zooms out one level.
- Accessibility: tiles form a focusable group; the breadcrumb is a `nav` marking the current level; a polite live region announces path, value, share of parent and shading; a hidden table lists every node.
- Small tiles hide their labels, and a number too wide for its tile is left out rather than cut; they are still reachable by hover, keyboard and the hidden table.
- Use stable ids so a new size measure morphs tiles instead of rebuilding them. Comfortable up to a few hundred nodes.
- Style: Tiles (see `@/lib/tiles`): every leaf is a solid block with soft corners, and a top-level group is a quiet frame around its tiles. Colour means one thing at a time: the shading measure along the ramp when `colorLabel` is set; otherwise a series colour per top-level branch (`--series-1` to `--series-4` in order, neutral from the fifth), or each tile's size along the ramp when the tree is a flat list. The tile read out turns to ink and its group's frame steps up; with series colours the other groups drop to 35%.
- `surface: 'flood'` puts the treemap on a card that takes the ramp's colour for the tile read out (its measure, or its size), or for the average at rest. Tiles become strengths of white.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--series-1` to `--series-4`, `--on-flood`, `--line`, `--line-strong`, `--ink`, `--ink-2`, `--ink-3`, `--surface`, `--accent` (the ring of `selected`) and the `--tooltip-*` colors; `flood` also reads `--flood-low`, `--flood-mid` and `--flood-high`.
