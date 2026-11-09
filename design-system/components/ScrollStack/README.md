# ScrollStack

Cards that pin one after another as you scroll, each landing a little lower than the last so their tops stay in view, while the cards beneath shrink and dim.

## When to use

- A short sequence read in order on a landing or onboarding page: three to six steps, features or plan stages.
- When each card is worth a moment of attention and the order matters.
- Not for long lists or anything people compare side by side; use a list or `Timeline`. For one-at-a-time decisions, use `CardStack`.

## Usage

```js
const { ScrollStack } = window.Iris

h(
  ScrollStack,
  { top: 72, 'aria-label': 'Getting started with CapyDB' },
  h('div', null, h('h3', null, 'Create a project'), h('p', null, 'Every project gets its own database cell.')),
  h('div', null, h('h3', null, 'Copy the pooled connection string'), h('p', null, '…')),
)
```

## Props

| Prop             | Type        | Default | Description                                                                                   |
| ---------------- | ----------- | ------- | --------------------------------------------------------------------------------------------- |
| `children`       | `ReactNode` | —       | Required. One child per card, in order. The stack draws each card's surface; you fill it.     |
| `top`            | `number`    | `24`    | Where the first card pins, in px from the top of the scroll area. Raise it to clear a header. |
| `peek`           | `number`    | `16`    | How much of each stacked card stays in view above the next, in px.                            |
| `gap`            | `number`    | `96`    | Space between cards before they stack, in px.                                                 |
| …`ul` attributes |             |         | `className`, `aria-label`, `id`.                                                              |

## Notes

- Native scroll only: cards are `position: sticky` and the stack follows whatever scrolls it, the nearest scroll area or the window, with no wheel handling of its own. In a scroll area, the stack adds room after the last card so it can reach its place; on a page, the content after it provides that room.
- Renders a list (`ul`/`li`), so screen readers hear how many cards there are; give it an `aria-label`. Cards keep their DOM order and every card is reachable by keyboard in turn.
- Reduced motion: a plain list, cards `gap` apart, with nothing pinned, scaled or dimmed.
- Each card that lands on top shrinks the ones beneath by 5% (down to 80%) from their top edge and dims them toward `scrim`. Cards are `surface` with `shadow-card` and `rounded-card`, padded 24px.
- Cards of similar height stack most cleanly; a shorter card on top lets the bottom of the one beneath show.
