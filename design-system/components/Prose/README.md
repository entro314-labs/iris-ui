# Prose

Typesetting for rendered Markdown and articles: headings, links, lists, quotes, inline and block code, tables, images and rules on the system type and colours, with a not-prose escape.

## When to use

- Content you do not write element by element: rendered Markdown, release notes, help articles, a document body.
- `size="sm"` inside app panels and side sheets, `md` for reading pages.
- Not for UI copy you lay out yourself; use `Text`. For code with a filename and copy button, use `CodeBlock` (inside `.not-prose`).

## Usage

```js
const { Prose } = window.Iris

h(Prose, { as: 'article', dangerouslySetInnerHTML: { __html: renderMarkdown(page.body) } })
h(
  Prose,
  { size: 'sm' },
  h('h3', null, 'Before you start'),
  h('ul', null, h('li', null, 'A project, which is one repository.')),
)
```

## Props

| Prop       | Type                                        | Default | Description                                                |
| ---------- | ------------------------------------------- | ------- | ---------------------------------------------------------- |
| `size`     | `"sm" \| "md"`                              | `"md"`  | 14px or 16px text, both with relaxed (1.625) leading.              |
| `as`       | `"div" \| "article" \| "section" \| "main"` | `"div"` | Element rendered.                                          |
| `...props` | `HTMLAttributes`                            | –       | `className`, `dangerouslySetInnerHTML`, `id` and the rest. |

## Notes

- Styles come from the `iris-prose` utility in the foundation's `animations.css`, so `className="iris-prose"` works without the component.
- Every rule is wrapped in `:where()`, so a class on an element inside always wins; anything inside an element with `.not-prose` keeps its own styles.
- Sizes are in `em`: the root's font size scales headings, code and tables together. The first and last child sit flush.
- Sanitise HTML from users before passing it to `dangerouslySetInnerHTML`.
