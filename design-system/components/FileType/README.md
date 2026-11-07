# FileType

A page with a folded corner and the file extension on a band tinted by its family, read from a name, path, URL or MIME type; `fileTypeOf` returns the extension and family.

## When to use

- Attachments, uploads, document checklists and file lists, where the kind of file helps people find the one they want.
- Next to a file name and size in a row or an `Item`.
- Not as a button by itself; put it in a row or link that names the file.

## Usage

```js
const { FileType, fileTypeOf } = window.Iris

h(FileType, { type: 'employment-contract.pdf', size: 'sm' })
fileTypeOf('image/heic') // { extension: 'heic', category: 'image' }
```

## Props

| Prop    | Type                   | Default   | Description                                                   |
| ------- | ---------------------- | --------- | ------------------------------------------------------------- |
| `type`  | `string`               | –         | A file name, path, URL (query and hash ignored) or MIME type. |
| `label` | `string`               | extension | Text on the band, cut to four characters.                     |
| `size`  | `"sm" \| "md" \| "lg"` | `"md"`    | 28, 36 or 48px tall.                                          |

Families: document, spreadsheet, presentation, image, video, audio, archive, code, data and other.

## Notes

- `role="img"` named "PDF document", "CSV spreadsheet" and so on; the band text is hidden from assistive tech.
- The page is drawn on `surface` with a `line-strong` hairline and the fold on `inset`. The band takes a chart series colour at 18% as a quiet family tint and keeps its label in `ink`, so colour is never the only signal.
- Static: no motion.
