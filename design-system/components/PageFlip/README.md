# PageFlip

A book whose pages turn like paper: drag a corner and the page folds along the line under the pointer, tap to turn, or page with the arrow keys and the buttons below.

## When to use

- Short paged content that reads as a printed piece: a handbook, a guide, a brochure, a menu, a report people leaf through.
- When the act of turning is part of the experience, on a landing or showcase page.
- Use **Carousel** for a row of peers people browse, **Bookshelf** to pick one book from a row, and plain scrolling **Prose** for anything people need to search, copy or read at length.

## Usage

```js
const { PageFlip } = window.Iris

h(PageFlip, {
  label: 'notdocs product handbook',
  pages: [cover, roadmap, searchSpec, pricingDecision, outage, weeklySync, back],
  onPageChange: (page) => track('handbook_page', page),
})
```

## Props

| Prop           | Type                     | Default      | Description                                                                                                                      |
| -------------- | ------------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `label`        | `string`                 | — (required) | Names the book for assistive technology.                                                                                         |
| `pages`        | `ReactNode[]`            | — (required) | Pages in reading order. The first is the cover, alone on the right. You provide each page's content; the paper is drawn for you. |
| `onPageChange` | `(page: number) => void` | —            | Called with the index of the first page in view after a turn settles.                                                            |
| `className`    | `string`                 | —            | Extra class on the root. The book is at most 672px wide and fills narrower containers.                                           |

## Notes

- The book is 3:2 and each page is a size container, so content sized in `cqw` scales with the book. Below 520px of width the book shows one page at a time: the left edge of the page goes back, the rest turns forward.
- Pointer: a mouse near a corner lifts it; drag a corner past the spine and let go to turn, or let go before the spine to drop it back; a tap turns at once. The closed book slides to centre its cover and back cover.
- Keyboard: the pages are a focusable group, and Left and Right turn a page from it or from either button. The buttons stay focusable at either end (`aria-disabled`), and the page count is announced politely.
- The turning page and its back are drawn copies, hidden from assistive technology; only the open spread is read.
- Reduced motion: no corner travels and nothing lifts on hover; a turn crossfades the spread, and the book recentres without sliding.
- Reads `surface` (front of a page), `canvas` (the back of a turning page), `ink`, `ink-2`, `ink-3` (the count and disabled arrows), `scrim` and `scrim-soft` (the fold shadow and the gutter shade). Uses `Button`.
