# Dialog

A centered modal surface for decisions and short forms that need full attention before work continues.

## When to use

- Confirming a destructive or irreversible action (delete, revoke, restore over current data).
- Short focused forms (rename, invite one person) that should block the page until done.
- Not for side editing that benefits from seeing the page: use `Drawer`. Not for lightweight contextual controls: use `Popover`.

## Usage

```js
const { Dialog, DialogTrigger, DialogContent, DialogClose, Button } = window.Iris

h(
  Dialog,
  null,
  h(DialogTrigger, { render: h(Button, { variant: 'secondary' }) }, 'Delete project'),
  h(
    DialogContent,
    { title: 'Delete project “blog”?', description: 'Deleting removes the project and its database cell.' },
    h(DialogClose, { render: h(Button, { variant: 'ghost' }) }, 'Cancel'),
    h(Button, { variant: 'danger' }, 'Delete project'),
  ),
)
```

## Props

**Dialog** (root, wraps Base UI Dialog Root)

| Prop           | Type                      | Default | Description                                 |
| -------------- | ------------------------- | ------- | ------------------------------------------- |
| `open`         | `boolean`                 | —       | Controlled open state.                      |
| `defaultOpen`  | `boolean`                 | `false` | Initial state when uncontrolled.            |
| `onOpenChange` | `(open: boolean) => void` | —       | Called whenever the dialog opens or closes. |
| `modal`        | `boolean`                 | `true`  | Base UI modal behaviour.                    |

**DialogContent**

| Prop                 | Type                           | Default          | Description                                                                 |
| -------------------- | ------------------------------ | ---------------- | --------------------------------------------------------------------------- |
| `title`              | `string`                       | —                | Required. Dialog heading; a changed title cross-fades in place.             |
| `description`        | `string`                       | —                | Optional supporting text, linked via `aria-describedby`.                    |
| `size`               | `"sm" \| "md" \| "lg" \| "xl"` | `"md"`           | Width: 360, 440, 560 or 720px, always with a margin from the screen edges.  |
| `children`           | `ReactNode`                    | —                | Body: fields and the action row.                                            |
| `closeLabel`         | `string`                       | `"Close dialog"` | Accessible name of the close button.                                        |
| `bare`               | `boolean`                      | `false`          | Draws no panel, header or close button; the content is the whole surface.   |
| `footer`             | `ReactNode`                    | —                | The actions, pinned to the lower edge while the content scrolls under them. |
| …Base UI Popup props |                                |                  | e.g. `initialFocus`, `finalFocus`, `className`.                             |

`DialogTrigger` and `DialogClose` are the Base UI primitives; pass your own button as `render`.

## Notes

- Focus moves into the dialog on open (the panel itself after a click; after a keyboard open, or when the page opens it, the first control of the content, not the close button; redirect it with `initialFocus`), is trapped while open, and returns to the trigger. Escape and an overlay click close it; observe or cancel a close with `onOpenChange(open, details)`. The close button is labelled "Close dialog" (`closeLabel`).
- Put the buttons of a form that can grow taller than the screen in `footer`: they stay in reach and the fields scroll under them. A button there submits a form in the content through its `form` attribute.
- `bare` is for content that brings its own frame, such as a `CommandPalette`: the dialog only places it, traps focus and dims the page. The title and description still name it for screen readers. The dialog is centred; pass `className="mt-[12dvh] mb-auto"` to hold a palette near the top, so it does not move as its list grows and shrinks.
- Opens with an 8px rise and slight scale on a spring; closing is shorter. Reduced motion uses a plain fade.
- Portals to `body` and covers the viewport with an overlay.
- Reads `--surface`, `--line`, `--ink`, `--ink-2`, `--scrim`, `--text-lg`, `--radius-surface` and `--shadow-floating`, plus what `Button` reads (the close button).
