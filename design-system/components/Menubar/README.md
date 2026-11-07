# Menubar

A row of menus as at the top of an editor: arrow keys move between names, an open menu hands over to its neighbour on hover or ← →, and menus hold actions with key hints, checkboxes, radio groups and submenus.

## When to use

- A document or editor surface with enough commands to group under a few names: File, Edit, View.
- When a toggle (show comments) or a choice (the query view) belongs with the commands rather than in a settings page.
- Not for page navigation; use `SiteHeader` or `LineNav`. For one menu on a row or a button, use `DropdownMenu`; for right-click, `ContextMenu`.

## Usage

```js
const { Menubar } = window.Iris

h(Menubar, {
  label: 'Roadmap',
  framed: true,
  menus: [
    { label: 'File', items: [{ label: 'New page', shortcut: '⌘N', onSelect: newPage }] },
    {
      label: 'View',
      items: [
        { type: 'checkbox', label: 'Comments', checked: comments, onCheckedChange: setComments },
        { type: 'separator' },
        { type: 'radio', label: 'Query view', value: view, onValueChange: setView, options: views },
      ],
    },
  ],
})
```

## Props

| Prop          | Type            | Default | Description                                    |
| ------------- | --------------- | ------- | ---------------------------------------------- |
| `menus`       | `MenubarMenu[]` | –       | `{ label, items }` for each menu, in order.    |
| `label`       | `string`        | –       | Names the bar for screen readers.              |
| `framed`      | `boolean`       | `false` | Sets the bar on a raised pill, like `Toolbar`. |
| `defaultOpen` | `string`        | –       | The label of a menu open on first render.      |

**Entries** (`items`): an action `{ label, onSelect, icon, shortcut, disabled, destructive }`; `{ type: 'checkbox', label, checked, onCheckedChange, shortcut }`; `{ type: 'radio', label, value, onValueChange, options }`; `{ type: 'submenu', label, icon, items }`; `{ type: 'separator' }`. `shortcut` is a hint only; bind the key yourself.

## Notes

- The menu names are pill buttons on the `Toolbar` scale; the open one takes the pressed tint. The menus are the `DropdownMenu` panel, rows and entrance, with the row under the pointer or focus on `hover`.
- Keyboard: ← → and Home / End move between names; ↓, Enter or Space opens one. Inside a menu, → opens a submenu and otherwise moves to the next menu, ← closes a submenu or moves to the previous one. Escape closes and returns focus to the name.
- The menus are not modal, so the pointer can slide from one name to the next while a menu is open, as in a desktop menu bar.
- Checkbox and radio rows stay open when chosen, so several can be set in one visit.
- Reduced motion: the panel fades without moving.
