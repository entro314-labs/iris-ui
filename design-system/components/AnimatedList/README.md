# AnimatedList

A scrolling list of rows that pop in as they scroll into view, with a highlight that glides to the row under the pointer or the arrow keys, and one row that can be chosen.

## When to use

- A browsable list where one item is picked and opened: recent documents, saved prompts, a file shelf.
- Up to a few dozen rows with an icon, a title, a second line and a short value at the end.
- Not for filtering by typing; use `SearchList` or `Combobox`. Not for reordering; use `ReorderableList`. Not for live job status; use `TaskRows`. For a plain static list of records or links, use `Item` in an `ItemGroup`.

## Usage

```js
const { AnimatedList } = window.Iris

h(AnimatedList, {
  label: 'Recent documents',
  items: [
    { id: 'roadmap', title: 'Roadmap', description: 'Page', meta: '22 Sep', icon: pageIcon },
    { id: 'add-login', title: 'Add login', description: 'Task · doing · p1', meta: '21 Sep', icon: taskIcon },
  ],
  value,
  onValueChange: setValue,
  className: 'max-h-80',
})
```

## Props

| Prop            | Type                                                                                     | Default | Description                                                              |
| --------------- | ---------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------ |
| `items`         | `{ id: string; title: string; description?: string; meta?: string; icon?: ReactNode }[]` | –       | The rows. `icon` is a 16–18px glyph shown in a well.                     |
| `label`         | `string`                                                                                 | –       | Names the list for screen readers.                                       |
| `value`         | `string \| null`                                                                         | –       | The chosen row's `id`, controlled.                                       |
| `defaultValue`  | `string \| null`                                                                         | `null`  | The chosen row's `id` on first render, uncontrolled.                     |
| `onValueChange` | `(value: string) => void`                                                                | –       | Called when a row is clicked or chosen with Enter or Space.              |
| `animation`     | `"pop" \| "slide" \| "fade"`                                                             | `"pop"` | How rows arrive: scale up from small, travel further, or drift a little. |
| `className`     | `string`                                                                                 | –       | Size the list here; it scrolls past a max height of 24rem by default.    |

## Notes

- It is a `listbox` with `option` rows. Tab focuses the list; Arrow up and down, Home and End move the highlight (`aria-activedescendant`) and scroll it into view; Enter or Space chooses the highlighted row, which takes `aria-selected`. Pointing at a row moves the highlight; clicking chooses it. The highlight and the chosen row are separate: pointing never changes the choice.
- Rows wait out of view until the list is on screen, then arrive one after another (`stagger.item`). Rows that scroll out go back the way they left and return as they scroll in again.
- Motion: rows enter on the `smooth` spring with a `standard` fade; the highlight glides on the `snappy` spring. Reduced motion fades rows in place and moves the highlight at once.
- The edges fade where there is more to scroll (`ScrollFade`). The keyboard ring is drawn around the tray, since the scroller's own would sit under the fade.
- Tokens: `canvas` tray with `shadow-card` and the `window` radius; `surface` rows with `shadow-card` and the `card` radius; `line-strong` highlight edge; `accent-tint` for the chosen row; `inset` icon wells; `ink-2` second lines and values.
