# PullQuote

One standout quote set large with hanging quotation marks, and its author on a hairline below.

## When to use

- A single endorsement between sections of a landing page, or a quote inside an article.
- When the quote should read as a citation: with a `url`, the whole figure is one link to the source.
- Not for a wall of reviews; use `ReviewSummary` or a testimonials block. Not for an inline remark in running text; use a plain `blockquote`.

## Usage

```js
const { PullQuote } = window.Iris;

h(PullQuote, {
  quote: "Our specs live next to the code they describe now, and the agents read the same files we do.",
  authorName: "Katerina Vlachou",
  authorTagline: "Product lead, notdocs",
  url: "https://notdocs.dev",
});
```

## Props

| Prop            | Type     | Default  | Description                                                                 |
| --------------- | -------- | -------- | --------------------------------------------------------------------------- |
| `quote`         | `string` | required | The quote without quotation marks; the component hangs its own.             |
| `authorName`    | `string` | required | Who said it.                                                                |
| `authorTagline` | `string` | —        | Their role, set after the name on wide screens and under it on narrow ones. |
| `url`           | `string` | —        | The source. The name becomes a link whose hit area covers the whole figure. |
| `className`     | `string` | —        | Extra classes on the figure.                                                |

## Notes

- Markup is a `figure` with a `blockquote` and a `figcaption`. The quotation marks are decorative and hidden from assistive technology; the link opens in a new tab and shows a focus ring around the whole figure.
- Links go through `IrisProvider`, so a Next.js app can pass its own `Link`.
- Reads `--ink`, `--ink-2`, `--ink-3`, `--line` and `--accent`.
