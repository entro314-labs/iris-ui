# Cascader

A select for a choice inside a hierarchy: the panel shows one column per level, pointing or → opens the next, and only a leaf can be chosen; the trigger shows the whole path.

## When to use

- A value that only makes sense with its parents: a neighbourhood in a city in a country, a document type inside a project, a category inside a department.
- Two to four levels, each short enough to scan.
- Not for a flat list; use `Select` or `Combobox`. Not for browsing or managing a tree; use `TreeView`. For long levels that need typing, use `Combobox` per level.

## Usage

```js
const { Cascader } = window.Iris

h(Cascader, {
  label: 'Listing area',
  options: [
    {
      value: 'gr',
      label: 'Greece',
      children: [{ value: 'athens', label: 'Athens', children: [{ value: 'pangrati', label: 'Pangrati' }] }],
    },
  ],
  value: area,
  onValueChange: setArea,
})
```

## Props

| Prop            | Type                       | Default    | Description                                       |
| --------------- | -------------------------- | ---------- | ------------------------------------------------- |
| `label`         | `string`                   | –          | The field label.                                  |
| `description`   | `string`                   | –          | A hint under the field.                           |
| `options`       | `CascaderOption[]`         | –          | `{ value, label, children?, disabled? }`, nested. |
| `value`         | `string[]`                 | –          | The chosen path, top level first. Controlled.     |
| `defaultValue`  | `string[]`                 | `[]`       | The path chosen on first render.                  |
| `onValueChange` | `(path: string[]) => void` | –          | Called when a leaf is chosen.                     |
| `placeholder`   | `string`                   | `"Choose"` | Shown before anything is chosen.                  |
| `separator`     | `string`                   | `"/"`      | Between the levels in the trigger.                |
| `disabled`      | `boolean`                  | `false`    | Disables the trigger.                             |
| `defaultOpen`   | `boolean`                  | `false`    | Opens the panel on first render.                  |

## Notes

- The trigger and panel are `Select`'s: the same field, the same floating panel and entrance, rows on `hover`. The path shows its parents in `ink-2` and the leaf in `ink`.
- Keyboard: ↑ ↓ Home End move in a column, → or Enter opens the next column, ← goes back a level, Enter or Space on a leaf chooses it and closes. Escape closes and returns focus to the trigger. Opening lands on the chosen leaf.
- Each column is a listbox named by its parent, so a screen reader hears where it is.
- A new column slides in 6px on the `snappy` spring; under reduced motion it appears at once.
