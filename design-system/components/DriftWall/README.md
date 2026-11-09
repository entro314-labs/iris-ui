# DriftWall

A tilted wall of tiles drifting in columns, neighbouring columns running opposite ways, the column under the pointer holding still while its tile lifts toward you.

## When to use

- Behind a landing hero or a gallery intro, to show the breadth of a catalogue (rooms, notes, boards) at a glance.
- As a decorative backdrop: with no links among the tiles it is hidden from assistive technology, so anything people must read goes in the page itself.
- Not for browsing or choosing items; use `Carousel` or a grid. For a single row of names or quotes, use `Marquee`.

## Usage

```js
const { DriftWall } = window.Iris

h(DriftWall, {
  items: rooms.map((room) => ({ src: room.photo })),
  columns: 5,
  style: { height: 420 },
})
```

## Props

| Prop         | Type              | Default | Description                                                                                                                  |
| ------------ | ----------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `items`      | `DriftWallItem[]` | —       | Required. `{ src?, alt?, content?, href? }`: a picture that fills the tile, or any `content` node drawn on the tile surface. |
| `columns`    | `number`          | `5`     | Number of columns, never more than there are items. Items are dealt across them in order.                                    |
| `tileWidth`  | `number`          | `200`   | Tile width in px.                                                                                                            |
| `tileHeight` | `number`          | `132`   | Tile height in px.                                                                                                           |
| `speed`      | `number`          | `40`    | Drift speed in px per second; each column runs a little faster or slower.                                                    |
| `direction`  | `"up" \| "down"`  | `"up"`  | Which way the first column travels; the next runs the other way, and so on.                                                  |
| `paused`     | `boolean`         | `false` | Stops the drift, for a Pause control beside the wall.                                                                        |
| `label`      | `string`          | —       | Names the wall for assistive technology when its tiles are links.                                                            |
| `className`  | `string`          | —       | Extra classes on the root.                                                                                                   |
| `style`      | `CSSProperties`   | —       | The wall is 384px tall by default; set `height` here to change it.                                                           |

## Notes

- Decorative by default: when no item has an `href` the whole wall is `aria-hidden` and nothing in it takes focus. With links, the wall is a labelled group, each tile is a link named by its `alt` or content, and only one copy of each tile is in the tab order (the repeats are `aria-hidden` with `tabIndex=-1`). Focusing a tile stops its column and brings the tile to the middle of the wall.
- Moving content should have a way to stop it: the column under the pointer holds, and `paused` lets you add a Pause button.
- Reduced motion: the wall stands still, does not lean with the pointer, and tiles do not lift; the veil still clears on hover.
- The drift runs on `requestAnimationFrame` and stops while the wall is scrolled out of view.
- Tiles are `canvas` cards with `shadow-card` and `rounded-card`, under a `page` veil at 45% that clears on hover or focus; the wall fades into its sides and top with an alpha mask, so it sits on any ground. Pictures render through the IrisProvider image.
