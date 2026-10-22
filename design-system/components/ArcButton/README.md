# ArcButton

The arc-library button: a clear, responsive action with quiet secondary states, a measured press, and labels that crossfade in place.

## When to use
- The default action control in forms, dialogs, toolbars and page headers — primary for the one main action, secondary for alternatives, ghost for low-emphasis actions, danger for destructive ones.
- When a label changes after a press ("Save" to "Saved"): the width springs to the new label instead of snapping.
- For a save-style action that runs async work and confirms itself, use `ActionButton`. For a primary action with a menu of alternatives, use `SplitButton`.
- For the rounded pill buttons used inside beautiful-ui AI surfaces (approval cards, agent screens), use `Button`.

## Usage
```jsx
const { ArcButton } = window.Arcade;

function SaveBar({ saving, onSave }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <ArcButton variant="ghost">Cancel</ArcButton>
      <ArcButton loading={saving} onClick={onSave}>Publish changes</ArcButton>
    </div>
  );
}
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"primary" \| "secondary" \| "ghost" \| "danger"` | `"primary"` | Visual weight. `danger` is an outlined button with a danger label. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Control height, from the `--control-height-*` tokens. |
| `loading` | `boolean` | `false` | Shows a spinner over the label, sets `aria-busy`, and swallows clicks while keeping focus. |
| `disabled` | `boolean` | — | Native disabled. Outlined variants keep their shape and fade only the label. |
| `children` | `ReactNode` | — | Label text and/or an inline SVG icon. An icon-only child is treated as an icon for the morph. |
| `...props` | `ButtonHTMLAttributes` | — | Any native button attribute (`type`, `onClick`, `aria-*`). The ref is forwarded to the `<button>`. |

## Notes
- Loading uses `aria-disabled` rather than `disabled`, so a keyboard user keeps focus through an async action; it also announces as busy.
- Icon-only buttons need an `aria-label`.
- Press scale is driven by Motion (`whileTap`) and is skipped for reduced motion, while loading or disabled, and for buttons that anchor a popup (`aria-haspopup`, `data-state`, `role="combobox"`) so menus never measure a shrunken trigger.
- Reads `--foreground`, `--background`, `--surface`, `--surface-muted`, `--border`, `--danger`, `--text-secondary`, `--radius-control`, `--control-height-*`.
- Exported as `ArcButton` in the Arcade bundle to avoid colliding with beautiful-ui's `Button`.

Source: arc-library `registry/components/button`
