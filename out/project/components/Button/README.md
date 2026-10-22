# Button

beautiful-ui's pill button — the core action style of Arcade's AI-interface surfaces, with six variants and three compact sizes.

## When to use
- Actions inside AI surfaces built from beautiful-ui primitives: approval cards, recommendation cards, agent screens, selection toolbars.
- `accent` for the one AI-forward action ("Ask Arcade"), `success` for approve, `quiet` for dense action rows that should stay transparent until hovered.
- For general app chrome (forms, dialogs, page headers) with loading and label morphing, use `ArcButton`. For async save actions with built-in feedback, use `ActionButton`.

## Usage
```jsx
const { Button } = window.Arcade;

<div style={{ display: "flex", gap: 8 }}>
  <Button variant="quiet" size="sm">Dismiss</Button>
  <Button variant="secondary" size="sm">Review plan</Button>
  <Button variant="success" size="sm" onClick={approve}>Approve</Button>
</div>
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"primary" \| "secondary" \| "ghost" \| "accent" \| "success" \| "quiet"` | `"secondary"` | `primary` is ink-filled; `secondary` is a raised surface; `ghost` a soft fill; `accent`/`success` coloured fills; `quiet` transparent until hover. |
| `size` | `"xs" \| "sm" \| "md"` | `"md"` | `xs` 28px compact toolbar pill, `sm` 27px canonical action pill, `md` roomy pill with symmetric padding. |
| `className` | `string` | — | Merged with the variant classes. |
| `children` | `ReactNode` | — | Label, optionally with an inline SVG icon (gap is built in). |
| `...props` | `ButtonHTMLAttributes` | — | Any native button attribute. |

## Notes
- A plain `<button>`: native keyboard behaviour; add `aria-label` for icon-only use. Set `type="button"` inside forms.
- Press feedback is a CSS `active:scale-[0.96]` with a 150ms transition; disabled sets 50% opacity and `pointer-events: none`.
- Colours come from beautiful-ui tokens (`--ink`, `--canvas`, `--surface`, `--hover`, `--accent`, `--green`, `--shadow-btn`), so it follows both themes.
- `buttonVariants` (class-variance-authority) is exported from the source file for styling links as buttons.

Source: beautiful-ui `components/atoms/Button.tsx`
