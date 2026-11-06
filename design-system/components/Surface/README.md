# Surface

A plain container on one of the theme grounds (card, flat, raised, overlay, canvas or inset) with its matching edge, radius and padding.

## When to use

- Any box that needs the system's ground and edge but not the title, media and quick look of `Card`: a settings group, a panel, a code well.
- `canvas` for recessed working areas, `inset` for wells inside a surface (code, table headers).
- Not for content cards with a title and actions; use `Card`. For layout inside it, use `View`.

## Usage

```js
const { Surface } = window.Iris;

h(Surface, { padding: 4 }, "Bright double room in Pangrati");
h(Surface, { variant: "inset", radius: "control", padding: 3 }, h("code", null, "region: eu-north-1"));
```

## Props

| Prop      | Type                                                                                | Default  | Description                         |
| --------- | ----------------------------------------------------------------------------------- | -------- | ----------------------------------- |
| `variant` | `"card" \| "flat" \| "raised" \| "overlay" \| "canvas" \| "inset" \| "transparent"` | `"card"` | Ground and edge; see below.         |
| `radius`  | `"none" \| "control" \| "card" \| "panel" \| "window"`                              | `"card"` | Corner radius token.                |
| `padding` | spacing step (`0`–`24`)                                                             | –        | Inner space, read from `--space-N`. |
| `as`      | `"div" \| "section" \| "article" \| "aside" \| "li" \| "figure" \| …`               | `"div"`  | Element rendered.                   |

| Variant       | Ground    | Edge                                       |
| ------------- | --------- | ------------------------------------------ |
| `card`        | `surface` | `shadow-card`, a resting card              |
| `flat`        | `surface` | `shadow-hairline`, a 1px ring and no lift  |
| `raised`      | `surface` | `shadow-raised`, a hovered or lifted panel |
| `overlay`     | `surface` | `shadow-overlay`, menus and popovers       |
| `canvas`      | `canvas`  | none                                       |
| `inset`       | `inset`   | none                                       |
| `transparent` | none      | none                                       |

## Notes

- Every edge is baked into the shadow, so a Surface never adds a border on top (the brand book's hairline rule).
- No motion; add a transition through `className` if a surface changes variant on hover.
