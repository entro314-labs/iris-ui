# Button

The core action control: six variants, four sizes, a loading state that keeps focus, a label that crossfades when it changes, and a link form for navigation.

## When to use

- `primary` for the one main action of a view, `secondary` for alternatives, `ghost` and `quiet` for low-emphasis actions in dense rows, `danger` for destructive actions.
- `success` for approving.
- When a label changes after a press ("Restore" to "Restored"): the width springs to the new label instead of snapping.
- When the press goes to another page, pass `href`: the same look on a real link, so it opens in a new tab and shows its address.
- For an action that runs async work and confirms itself, use `ActionButton`; for a main action with a menu of alternatives, use `SplitButton`; for copying a value, use `CopyButton`.

## Usage

```js
const { Button } = window.Iris
function DeleteBar({ deleting, onDelete }) {
  return h(
    'div',
    { style: { display: 'flex', gap: 8 } },
    h(Button, { variant: 'ghost' }, 'Cancel'),
    h(Button, { variant: 'danger', loading: deleting, onClick: onDelete }, 'Delete project'),
  )
}
```

## Props

| Prop       | Type                                                                      | Default     | Description                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`  | `"primary" \| "secondary" \| "ghost" \| "quiet" \| "success" \| "danger"` | `"primary"` | Visual weight. `primary` is accent-filled, `secondary` outlined on the surface, `ghost` and `quiet` transparent until hovered, `success` a green fill, `danger` outlined with a red label.                      |
| `size`     | `"xs" \| "sm" \| "md" \| "lg"`                                            | `"md"`      | Height 28 / 32 / 36 / 40px; `xs` also uses smaller type.                                                                                                                                                        |
| `loading`  | `boolean`                                                                 | `false`     | Shows a spinner over the label, sets `aria-busy`, and swallows clicks while keeping focus.                                                                                                                      |
| `disabled` | `boolean`                                                                 | –           | Native disabled. Outlined variants keep their shape and fade only the label.                                                                                                                                    |
| `children` | `ReactNode`                                                               | –           | Label text and/or inline SVG icons. An icon-only child is treated as an icon for the morph, and the button becomes a circle as wide as its height. Give it an `aria-label`.                                     |
| `href`     | `string`                                                                  | –           | Renders a link instead of a button, through the link component set on `IrisProvider` (a plain `<a>` without one). Takes anchor attributes (`target`, `rel`, `download`); `loading` and `disabled` do not apply. |
| `...props` | `ButtonHTMLAttributes`                                                    | –           | Any native button attribute (`type`, `onClick`, `aria-*`). The ref is forwarded to the `<button>`, or to the `<a>` in the link form.                                                                            |

## Notes

- Loading uses `aria-disabled` rather than `disabled`, so a keyboard user keeps focus through an async action; it also announces as busy.
- Icon-only buttons need an `aria-label`. Set `type="button"` inside forms.
- A link cannot be disabled or loading. For an action that can, render a button and navigate from `onClick`.
- Press scale is driven by Motion and is skipped for reduced motion, while loading or disabled, and for buttons that anchor a popup (`aria-haspopup`, `data-popup-open`, `role="combobox"`), so menus never measure a shrunken trigger.
- Reads `--ink`, `--page`, `--surface`, `--hover`, `--line`, `--accent`, `--green`, `--red`, `--radius-button` and the control heights.
