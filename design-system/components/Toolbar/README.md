# Toolbar

A row or column of any controls that is one tab stop: arrow keys move between them, with groups, separators and compact tool buttons that can toggle.

## When to use

- A set of tools over an editor, canvas or table, where tabbing through every button would be slow.
- Mixed contents: tool buttons, toggles, a menu trigger, a status line, each a child you render.
- Not for a few actions defined as data with tooltips and shortcuts; use `FloatingButtonGroup`. For actions joined into one segmented surface, use `ButtonGroup`.

## Usage

```js
const { Toolbar, ToolbarGroup, ToolbarSeparator, ToolbarButton } = window.Iris;

h(
  Toolbar,
  { label: "Formatting" },
  h(
    ToolbarGroup,
    { label: "Text style" },
    h(ToolbarButton, { label: "Bold", icon: boldIcon, pressed: bold, onClick: toggleBold }),
    h(ToolbarButton, { label: "Italic", icon: italicIcon }),
  ),
  h(ToolbarSeparator),
  h(ToolbarButton, { label: "Ask ErmisAI", icon: sparkIcon }, "Ask ErmisAI"),
);
```

## Props

**Toolbar**

| Prop          | Type                         | Default        | Description                                                          |
| ------------- | ---------------------------- | -------------- | -------------------------------------------------------------------- |
| `label`       | `string`                     | –              | Accessible name, such as "Formatting".                               |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Direction of the tools and of the arrow keys that move between them. |
| `framed`      | `boolean`                    | `true`         | A raised surface behind the tools; `false` leaves them bare.         |

**ToolbarGroup**: `label` names a set of related tools for screen readers. **ToolbarSeparator**: a hairline across the toolbar's direction.

**ToolbarButton**

| Prop       | Type                | Default | Description                                                                    |
| ---------- | ------------------- | ------- | ------------------------------------------------------------------------------ |
| `label`    | `string`            | –       | Accessible name and tooltip; shown as text when there are no children or icon. |
| `icon`     | `ReactNode`         | –       | With no children, the button is a 32px square of the icon alone.               |
| `pressed`  | `boolean`           | –       | Makes it a toggle (`aria-pressed`), filled while on.                           |
| `...props` | `button` attributes | –       | `onClick`, `disabled`, `ref` and the rest.                                     |

## Notes

- `role="toolbar"` with `aria-orientation`. One tab stop: the control used last, else the first. ← and → (↑ and ↓ when vertical) move and wrap, Home and End jump to the ends, disabled controls are skipped, and right-to-left layouts flip the horizontal arrows.
- Text fields inside keep their arrow keys for the caret.
- Tool buttons answer a press with a small scale and colour; reduced motion keeps only the colour.
