# ContextCards

A stack of retrieved knowledge chunks, each with a title, size, excerpt and a source-file chip.

## When to use

- Show the retrieval context behind an answer (RAG chunks), so people can see which document each passage came from.
- Pair with `StreamingText` or `ChatPanel` to show the evidence for a reply.
- Not for web search results with links — use `ThinkingState` with `variant="Search"`. Not for inline citations inside prose — use `StreamingText`.

## Usage

```js
const { ContextCards } = window.Iris

h(ContextCards, {
  labels: { header: 'All chunks' },
  chunks: [
    {
      title: 'FairRent scoring rule',
      chars: '290 characters',
      body: 'Score = 50 − 50·log2(price ratio)…',
      source: 'FairRent API guide.pdf',
      href: '/files/fairrent-api-guide.pdf',
      badge: 'PDF',
      tone: 'bg-red',
    },
    {
      title: 'Dataset catalog row',
      chars: '1,250 characters',
      body: 'Mortgage lending volume: ECB, million EUR…',
      source: 'Dataset catalog.csv',
      badge: 'CSV',
      tone: 'bg-green',
    },
  ],
})
```

## Props

| Prop        | Type                                                                                                                            | Default                             | Description                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chunks`    | `{ key?: string; title: string; chars: string; body: ReactNode; source: string; href?: string; badge: string; tone: string }[]` | 2 FairRent and dataset chunks       | One card per chunk. `chars` is the quiet text at the end of the title bar, `body` the excerpt, as text or with marks around the words that matched. `href` opens the source in a new tab from its chip. `badge` is the short file-type label in the chip, and `tone` is a background utility class for the badge (for example `bg-red`, `bg-green` or `bg-accent`). |
| `labels`    | `Partial<{ header: string; count: string }>`                                                                                    | `All chunks` / the number of chunks | Header text and the count pill.                                                                                                                                                                                                                                                                                                                                     |
| `columns`   | `1 \| 2`                                                                                                                        | `1`                                 | Two columns fill the parent's width and fall back to one below 640px of it.                                                                                                                                                                                                                                                                                         |
| `className` | `string`                                                                                                                        | —                                   | Extra classes on the outer column (max 380px wide with one column).                                                                                                                                                                                                                                                                                                 |
| `variant`   | `string`                                                                                                                        | —                                   | Accepted for gallery parity. It has no effect.                                                                                                                                                                                                                                                                                                                      |

## Notes

- `title` doubles as the React key unless a chunk has a `key`.
- Cards fade up in sequence, and the source chips pop in after about 700ms.
- The source chip is a link when the chunk has an `href`, rendered with the app's link component from `IrisProvider`, and plain text otherwise.
- Reads `--surface`, `--inset`, `--line`, `--ink`, `--ink-2` and `--ink-3`, plus `shadow-card` and `shadow-btn`.
