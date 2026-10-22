# ExpandableCard

A summary card whose header button grows the card in width and height to reveal its details in place.

## When to use
- Dense dashboards where each card shows a status line and only some readers need the breakdown.
- Cards that should be able to widen into spare room when opened (`expandedWidth`).
- Not for lists of FAQ-style sections where only one should be open: use `Accordion`. For a modal detail view use `Dialog`.

## Usage
```js
const { ExpandableCard } = window.Arcade;

h(ExpandableCard, { title: 'Knowledge sync', description: 'Healthy · last run 3 hours ago', width: 400, expandedWidth: 520 },
  h('p', null, 'Embeds every file in the shared drive so agents can cite sources.')
);
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — | Required. Bold heading inside the trigger button. |
| `description` | `string` | — | Summary line; changed words roll in while unchanged words hold still. |
| `children` | `ReactNode` | — | Required. The details revealed when expanded. |
| `defaultExpanded` | `boolean` | `false` | Start open. |
| `width` | `number` | — | Collapsed width cap in px. The card is centered and never wider than its container; fills it when omitted. |
| `expandedWidth` | `number` | `width` | Width cap when open, so the card can grow sideways. |
| …`article` props | | | `className`, `style`, `onKeyDown`, `aria-*`. |

## Notes
- The whole header is a button with `aria-expanded` / `aria-controls`; Escape inside an open card closes it and returns focus to the header. Closed details are `inert`.
- Width and height animate on one non-overshooting spring (real size, not scale, so text never stretches); details fade in after the box makes room. Reduced motion snaps.
- Expansion is uncontrolled only; there is no `expanded` prop.
- Reads `--surface`, `--surface-muted`, `--border`, `--foreground`, `--text-secondary`, `--text-muted`.

Source: arc-library `registry/components/expandable-card`
