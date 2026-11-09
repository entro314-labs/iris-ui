# WidgetGrid

A dashboard of widgets on six columns that people arrange themselves, dragging a grip to move a widget and its corner to resize it, each body switching to a small, medium or large layout for its width.

## When to use

- A personal dashboard or overview page where each person picks the order and width of a handful of widgets: storage, backups, projects, connections.
- Widgets that have something useful to show at three widths; `render(size)` gets `'s'`, `'m'` or `'l'`.
- Store the `onLayoutChange` result to keep the arrangement.
- Not for a fixed marketing grid of features; use `FeatureBento`. Not for a single list in order; use `ReorderableList`. Not for split panes; use `ResizablePanels`.

## Usage

```js
const { WidgetGrid, Meter, StatusPill } = window.Iris

function ProjectOverview() {
  const [layout, setLayout] = React.useState([
    { id: 'storage', span: 2 },
    { id: 'backups', span: 4 },
  ])
  return h(WidgetGrid, {
    layout,
    onLayoutChange: setLayout,
    items: [
      {
        id: 'storage',
        title: 'Storage',
        render: (size) =>
          size === 's' ? '4.2 GiB of 10' : h(Meter, { label: 'Used', value: 42, size: 'sm', showValue: true }),
      },
      {
        id: 'backups',
        title: 'Backups',
        render: () => h(StatusPill, { tone: 'green' }, 'Verified'),
      },
    ],
  })
}
```

## Props

| Prop             | Type                             | Default            | Description                                                                                                                         |
| ---------------- | -------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `items`          | `WidgetGridItem[]`               | six CapyDB widgets | `{ id, title, icon?, render(size), defaultSpan? }`. `render` gets `'s'` (2 columns), `'m'` (3–4) or `'l'` (5–6); `defaultSpan` 2–6. |
| `layout`         | `{ id: string; span: number }[]` | —                  | Controlled order and widths in columns of six, 2 to 6. Unknown ids are dropped, missing widgets are added at the end.               |
| `defaultLayout`  | `{ id: string; span: number }[]` | items in order     | Starting order and widths when uncontrolled.                                                                                        |
| `onLayoutChange` | `(layout) => void`               | —                  | Called on every move and resize, including each step while dragging and the restore after Escape.                                   |
| `className`      | `string`                         | —                  | Extra classes on the root.                                                                                                          |

## Notes

- Pointer: drag the grip in a widget's title row. The widget follows the pointer, leaning a little into the direction it is dragged, and the others glide out of the way as it passes over them; dots mark the slots while it is held. Escape during a drag puts everything back. Drag the corner handle sideways to resize by whole columns. Grip and handle take touch too.
- Keyboard: Space or Enter on a grip lifts the widget; arrow keys move it (left and right through the order, up and down to the nearest widget in the next row), Space or Enter drops it, Escape cancels, and moving focus away drops it. Arrow keys on the corner handle resize. Every lift, move, drop and resize is announced in a live region; the grip's description holds the instructions.
- While a widget is hovered, focused, held or resized, the others dim to 45%.
- Rows are 176px with 12px gaps. Below 576px the grid folds to two columns: a two-column widget takes one, anything wider takes both, and gaps are filled densely.
- Motion: moves and the held widget's return glide on the `smooth` spring, the card's width follows a resize, and a body that changes size crossfades. With reduced motion widgets land in place at once, nothing leans or scales, and bodies swap with a short fade.
- Reads `--surface`, `--shadow-card`, `--shadow-floating`, `--radius-card`, `--ink`, `--ink-2`, `--ink-3`, `--hover`, `--hover-2`, `--line-strong` and `--accent`. Default widgets use `Meter`, `Sparkline` and `StatusPill`.
