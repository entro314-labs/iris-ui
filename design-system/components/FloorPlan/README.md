# FloorPlan

A floor plan drawn from rooms in metres: each room shows its name and area and can be selected, with door and furniture layers switched on and off and the indoor total underneath.

## When to use

- Listing pages and property tools, to show which room is on offer and how the flat is laid out.
- Choosing a room in a shared flat, or a unit in a building.
- Not for photos of a plan; use an image. Not for maps; use `MapPins`.

## Usage

```js
const { FloorPlan } = window.Iris

h(FloorPlan, {
  label: 'Two-bedroom flat in Kypseli',
  rooms: [
    { id: 'bed1', name: 'Bedroom', x: 0, y: 0, width: 3.6, height: 3.6 },
    { id: 'balcony', name: 'Balcony', x: 0, y: 3.6, width: 3.6, height: 1.4, outdoor: true },
  ],
  doors: [{ x: 0.6, y: 3.6, wall: 'horizontal', width: 1.2, swing: -1 }],
  value: room,
  onValueChange: setRoom,
})
```

## Props

| Prop                     | Type                   | Default       | Description                                                          |
| ------------------------ | ---------------------- | ------------- | -------------------------------------------------------------------- |
| `rooms`                  | `FloorRoom[]`          | –             | Rectangles in metres: `{ id, name, x, y, width, height, outdoor? }`. |
| `doors`                  | `FloorDoor[]`          | `[]`          | Hinge point, `wall` (`horizontal` or `vertical`), `width`, `swing`.  |
| `furniture`              | `FloorFurniture[]`     | `[]`          | Rectangles in metres.                                                |
| `value` / `defaultValue` | `string \| null`       | `null`        | The selected room.                                                   |
| `onValueChange`          | `(id \| null) => void` | –             | Called when a room is chosen or cleared.                             |
| `label` / `locale`       | `string`               | – / `"en-GB"` | Names the plan; formats areas.                                       |

## Notes

- Areas are measured from the rooms, so they always match the drawing. Outdoor spaces are dashed and kept out of the indoor total.
- Each room is a button named with its area; Enter or Space selects it, Escape clears. The caption reads the selected room's size and area.
- Doors and Furniture are `Switch`es for their layers; the selected room takes the accent tint.
