# MiddleTruncation

Text that fits its container by cutting from the middle, so both its start and its end stay readable.

## When to use

- File names that must keep their extension, connection strings, IDs and hashes that are recognised by both ends.
- In table cells, list rows and chips where the width changes with the layout.
- Not for prose; use `ExpandableText` or CSS `text-overflow` at the end.

## Usage

```js
const { MiddleTruncation } = window.Iris;

h(MiddleTruncation, { end: 4 }, "notdocs-search-spec-review-with-katerina-final.pdf");
h(MiddleTruncation, { minEnd: 6 }, "8f4c2e91d7a35b06c1e9a42f7d830b5e61c2a9f4");
```

## Props

| Prop        | Type     | Default  | Description                                                           |
| ----------- | -------- | -------- | --------------------------------------------------------------------- |
| `children`  | `string` | required | The text to fit.                                                      |
| `end`       | `number` | —        | Keep exactly this many characters at the end. Not with `minEnd`.      |
| `minEnd`    | `number` | —        | Split evenly, but keep at least this many at the end. Not with `end`. |
| `ellipsis`  | `string` | `"…"`    | What stands for the cut.                                              |
| `className` | `string` | —        | Extra classes; the font it measures with comes from these.            |

Also exported: `truncateMiddle(text, width, font, options)`, the pure fitting function.

## Notes

- Widths are measured on a canvas in the element's own font, by binary search, and fitted again on resize (once per frame) and when web fonts finish loading.
- The full text is the element's `title` and its accessible name, so screen readers never hear the cut version.
- The element is `display: block`; give it a width, or put it in a flex or grid cell with `min-width: 0`.
