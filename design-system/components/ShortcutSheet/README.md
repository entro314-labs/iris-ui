# ShortcutSheet

Every keyboard shortcut in one searchable sheet, grouped by section from a single shortcut map, opened with ?.

## When to use

- Any app with more than a handful of shortcuts.
- Keep one shortcut map and feed it to both your key bindings and this sheet, so they never drift apart. Pair it with `ShortcutRecorder` to let people change them.

## Usage

```js
const { ShortcutSheet } = window.Iris

h(ShortcutSheet, {
  sections: [{ title: 'Editing', shortcuts: [{ keys: ['⌘', 'B'], label: 'Bold' }] }],
})
```

## Props

| Prop                                    | Type                | Default                | Description                                |
| --------------------------------------- | ------------------- | ---------------------- | ------------------------------------------ |
| `sections`                              | `ShortcutSection[]` | –                      | `{ title, shortcuts: [{ keys, label }] }`. |
| `open` / `defaultOpen` / `onOpenChange` | `boolean`           | –                      | The sheet's open state.                    |
| `openWithQuestionMark`                  | `boolean`           | `true`                 | Opens on `?` outside text fields.          |
| `title`                                 | `string`            | `"Keyboard shortcuts"` | The dialog title.                          |

## Notes

- Built on `Dialog` at the large size, so focus, Escape and the entrance come from it. Keys are `kbd` elements in mono on a hairline cap.
- Search matches the action or an exact key, so typing "K" finds every shortcut that uses K.
