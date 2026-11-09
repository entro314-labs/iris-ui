# GlassIcons

A set of app-style icon tiles, each a coloured plate leaning out from behind a pane of frosted glass that carries the glyph.

## When to use

- A small launcher or shortcut set on a landing page, a home screen or an empty workspace, where a handful of destinations should feel tactile.
- Not for toolbars or dense navigation; use `Toolbar`, `ButtonGroup` or `SidebarNav`. Not for status: the tones are decoration, not meaning.

## Usage

```js
const { GlassIcons } = window.Iris

h(GlassIcons, {
  label: 'Apps',
  items: [
    { icon: databaseIcon, label: 'CapyDB', tone: 'series-1', href: '/capydb' },
    { icon: fileIcon, label: 'notdocs', tone: 'ink', href: '/notdocs' },
    { icon: mailIcon, label: 'Entropost', tone: 'series-2', href: '/entropost' },
  ],
})
```

## Props

| Prop        | Type                  | Default   | Description                                                                                                                        |
| ----------- | --------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `items`     | `GlassIconItem[]`     | —         | `{ icon, label, tone?, href?, onClick? }`. `icon` is a lucide icon; `label` names the tile; `href` makes it a link, else a button. |
| `columns`   | `number`              | `3`       | Tiles per row before wrapping. The row also wraps earlier on narrow containers.                                                    |
| `labels`    | `'hover' \| 'always'` | `'hover'` | `hover` shows a tile's label on hover and keyboard focus; `always` keeps every label visible.                                      |
| `label`     | `string`              | —         | Names the set; with it the row is a `role="group"`.                                                                                |
| `className` | `string`              | —         | Extra classes on the row.                                                                                                          |

`tone` is one of `series-1` (default), `series-2`, `series-3`, `series-4`, `accent`, `green`, `orange`, `red` or `ink`.

## Notes

- Each tile is a `button`, or the `IrisProvider` link when it has `href`. Its label is its text content, so it is the accessible name even while hidden; the glyph is `aria-hidden`. Tab moves between tiles, Enter (and Space on buttons) activates them, and keyboard focus draws the 2px `accent` outline around the tile and shows its label.
- Motion: the first time the set scrolls into view the plates swing out from behind the glass, the glass settles from 92% scale and the glyphs rise, one tile after another (70 ms apart). On hover or keyboard focus the plate leans further and the glass lifts 3px; the plate drifts against the pointer (not on touch), and a press scales the tile to 96%. With reduced motion the tiles rest at their final pose, with no hover movement, parallax or press scale, and labels appear without sliding.
- Tiles are 72px with 48px between them; glyphs are drawn at 28px.
- The plate is a gradient from its tone to a lighter mix of it; the glass is a white-to-clear wash with `backdrop-filter` blur, a light inner edge and a soft drop shadow. `ink` flips with the theme (graphite in light, silver in dark), and its glyph flips with it.
- Reads `--series-1`…`--series-4`, `--accent`, `--green`, `--orange`, `--red`, `--ink`, `--page`, `--surface`, `--scrim`, `--ink-2` and `--radius-surface`.
