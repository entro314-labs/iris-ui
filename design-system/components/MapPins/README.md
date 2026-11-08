# MapPins

Price pins over any map you pass in: crowded pins join a counted cluster, the pin shared with a list lifts with it, and a Search this area button can sit on top.

## When to use

- Search results with places: rooms, flats, desks, venues.
- Beside a result list, so hovering either one points at the other.
- Not a map engine: bring your own map and its projection.

## Usage

```js
const { MapPins } = window.Iris

h(
  MapPins,
  {
    label: 'Listings in Athens',
    pins: [{ id: 'pangrati', lat: 37.968, lng: 23.743, label: '€420', title: 'Bright double room in Pangrati' }],
    project: (lat, lng) => map.project([lng, lat]), // your map's own projection
    activeId,
    onActiveChange: setActiveId,
    onSearchArea: moved ? searchHere : undefined,
  },
  yourMapElement,
)
```

## Props

| Prop                              | Type                                | Default     | Description                                                         |
| --------------------------------- | ----------------------------------- | ----------- | ------------------------------------------------------------------- |
| `pins`                            | `{ id, lat, lng, label, title? }[]` | –           | `label` is the pin's text, such as a price.                         |
| `children`                        | `ReactNode`                         | –           | The map, drawn under the pins.                                      |
| `project`                         | `(lat, lng, size) => { x, y }`      | –           | Places a coordinate in pixels; without it `bounds` are spread flat. |
| `bounds`                          | `{ north, south, east, west }`      | –           | The area shown, for the flat projection.                            |
| `activeId` / `onActiveChange`     | `string \| null`                    | –           | The pin shared with a list.                                         |
| `onPinSelect` / `onClusterSelect` | `(id)` / `(ids)`                    | –           | A pin or a cluster was chosen.                                      |
| `onSearchArea`                    | `() => void`                        | –           | Shows "Search this area" on top.                                    |
| `clusterRadius`, `height`         | `number`                            | `44`, `420` | Pixels for clustering; the map's height.                            |

## Notes

- Clustering is a grid-free pass over projected points: a pin joins the first cluster within `clusterRadius`. The active pin is never folded into a cluster.
- Search this area is a secondary `Button`.
- Pins are pill buttons named with their title and label; a cluster is named with its count and labels. The active pin turns to `ink` and lifts slightly, which reduced motion drops.
