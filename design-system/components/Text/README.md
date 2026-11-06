# Text

Text set in one of the type roles from the brand book (display, title, heading, body, label, caption, code) with a tone, alignment, line clamp, balanced wrapping and tabular figures.

## When to use

- Any heading, paragraph or label that should follow the type scale without hand-picking size, weight, leading and tracking.
- Truncating a name to one line or a description to a few, or keeping changing numbers steady.
- Not for long Markdown or articles; wrap those in `Prose`. Display roles (Geist) are for marketing and landing surfaces; app screens use `title` and `heading`.

## Usage

```js
const { Text } = window.Iris;

h(Text, { variant: "title" }, "Bright double room in Pangrati");
h(Text, { tone: "muted", maxLines: 2 }, listing.description);
h(Text, { variant: "label", numeric: true }, "€420/month");
```

## Props

| Prop       | Type                                                                                                                                                                | Default     | Description                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------ |
| `variant`  | `"display-hero" \| "display-1…4" \| "title" \| "heading" \| "body-lg" \| "body" \| "label" \| "label-sm" \| "small" \| "caption" \| "micro" \| "code" \| "code-sm"` | `"body"`    | The type role, one class from the foundation's `tokens.css`.                                     |
| `as`       | `"h1"…"h6" \| "p" \| "span" \| "div" \| "label" \| "code" \| …`                                                                                                     | by role     | Displays and titles are headings, body roles are paragraphs, code is `code`, the rest are spans. |
| `tone`     | `"default" \| "muted" \| "subtle" \| "accent" \| "success" \| "warning" \| "danger" \| "inherit"`                                                                   | `"default"` | `--ink`, `--ink-2`, `--ink-3`, `--accent-ink`, the status colours, or the parent's colour.       |
| `align`    | `"start" \| "center" \| "end"`                                                                                                                                      | –           | Text alignment, following the writing direction.                                                 |
| `maxLines` | `number`                                                                                                                                                            | –           | Clamps with an ellipsis; `1` truncates on one line.                                              |
| `wrap`     | `"balance" \| "pretty"`                                                                                                                                             | –           | Balanced lines for short headings, no lone last word for paragraphs.                             |
| `numeric`  | `boolean`                                                                                                                                                           | `false`     | Tabular figures.                                                                                 |

## Notes

- Margins are reset to 0, so spacing comes from the layout around it (`View` `gap`).
- The role classes are plain CSS, so `className="title"` gives the same type in markup that does not use the component.
- No motion.
