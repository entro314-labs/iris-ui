# Dialog

A centered modal surface for decisions and short forms that need full attention before work continues.

## When to use
- Confirming a destructive or irreversible action (archive, delete, revoke).
- Short focused forms (rename, invite one person) that should block the page until done.
- Not for side editing that benefits from seeing the page: use `Drawer`. Not for lightweight contextual controls: use `Popover`.

## Usage
```js
const { Dialog, DialogTrigger, DialogContent, DialogClose, ArcButton } = window.Arcade;

h(Dialog, null,
  h(DialogTrigger, { asChild: true }, h(ArcButton, { variant: 'secondary' }, 'Archive project')),
  h(DialogContent, { title: 'Archive “Atlas onboarding”?', description: 'You can restore it for 30 days.' },
    h(DialogClose, { asChild: true }, h(ArcButton, { variant: 'ghost' }, 'Cancel')),
    h(ArcButton, { variant: 'danger' }, 'Archive project')
  )
);
```

## Props
**Dialog** (root, wraps Radix Dialog Root)

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` | `boolean` | — | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called whenever the dialog opens or closes. |
| `modal` | `boolean` | `true` | Radix modal behaviour. |

**DialogContent**

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — | Required. Dialog heading; a changed title cross-fades in place. |
| `description` | `string` | — | Optional supporting text, linked via `aria-describedby`. |
| `children` | `ReactNode` | — | Body: fields and the action row. |
| …Radix Content props | | | e.g. `onOpenAutoFocus`, `onEscapeKeyDown`, `className`. |

`DialogTrigger` and `DialogClose` are the Radix primitives; use `asChild` with your own button.

## Notes
- Focus moves into the dialog on open (the close button by default; redirect it with `onOpenAutoFocus`), is trapped while open, and returns to the trigger. Escape and an overlay click close it. The close button is labelled "Close dialog".
- Opens with an 8px rise and slight scale on a spring; closing is shorter. Reduced motion uses a plain fade.
- Portals to `body` and covers the viewport with an overlay.
- Reads `--surface`, `--surface-muted`, `--border`, `--foreground`, `--text-secondary`, `--text-lg`, radius and shadow tokens.

Source: arc-library `registry/components/dialog`
