# SourceCitations

An answer with numbered citations that show their source on hover and jump to it in the list below, each source linking back to where it is cited; citations appear as the text streams in.

## When to use

- AI answers and drafts that rely on sources a reader should be able to check: a newsroom draft, a research summary, a docs answer.
- Inside a chat message or an article body, as the text arrives.
- Not for a bibliography without inline references; use a list. For a whole agent run with its steps, use `AgentTrace`.

## Usage

```js
const { SourceCitations } = window.Iris

h(SourceCitations, {
  text: 'Yields touched an 18-month low [1], though one desk ties it to rates [2].',
  sources: [
    { outlet: 'Agora Business Review', title: 'Bond yields slide as surplus estimate climbs', date: '20 Oct 2026' },
    { outlet: 'Il Mercato Quotidiano', title: 'Southern spreads tighten on rate expectations', url: '/sources/2' },
  ],
})
```

## Props

| Prop                 | Type               | Default     | Description                                                                                                                                       |
| -------------------- | ------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`               | `string`           | –           | The answer with `[1]`-style citations (1-based into `sources`); blank lines split paragraphs.                                                     |
| `sources`            | `CitationSource[]` | –           | `{ outlet, title, url?, date?, excerpt? }`.                                                                                                       |
| `sourcesLabel`       | `string`           | `"Sources"` | Heading over the list.                                                                                                                            |
| `highlightClaims`    | `boolean`          | `false`     | Tints the words a citation backs while its number is hovered or focused, and every claim a source backs while that source is hovered in the list. |
| `collapsibleSources` | `boolean`          | `false`     | Folds the list behind a toggle with the outlets' initials and the count; choosing a citation opens it before jumping.                             |

## Notes

- Streaming: pass the text as it grows. A citation renders once its closing bracket arrives, so a half-streamed `[1` never flashes as a chip. A number with no matching source stays as plain text.
- Each citation is a button named "Source 2: outlet, title". Hover or focus opens a `HoverCard` with the outlet, date, title and excerpt; choosing it scrolls to the source and rings it briefly. Each source has back links, one per use (lettered a, b when there are several), that return to that spot in the text.
- A claim is the text from the last sentence end (or the previous citation) up to its number; numbers in a row such as `[2][3]` share one claim. The claim's last word stays on the same line as its numbers, so a number never starts a line alone.
- `highlightClaims` paints the claim in `accent-tint`; it is colour only and changes with `duration-fast`. The tint is a reading aid, not the only way to find a claim: the number's hover card still names its source.
- `collapsibleSources` turns the heading into a pill toggle (`aria-expanded`, `aria-controls` on the list). The list opens with the smooth spring on its height, or a short fade with reduced motion.
- Scrolling is smooth unless reduced motion is on; the ring is a short colour fade, not movement.
- Name real publications only when they really are the source; demos use fictional outlets.
