# DocumentChecklist

The documents a process needs, each missing, uploaded, in review, verified or rejected, with expiry warnings, reviewer notes and upload in place.

## When to use

- Relocation, verification, tenancy and onboarding flows that collect documents.
- Review queues where a reviewer leaves a note on a document.
- Not for a general file list; use `FileUpload`. Pair it with `FileDropzone` when a step collects many files.

## Usage

```js
const { DocumentChecklist } = window.Iris

h(DocumentChecklist, {
  label: 'Lisbon to Athens · Documents',
  documents: [
    { id: 'passport', name: 'Passport', status: 'verified', expires: '2029-03-18' },
    { id: 'afm', name: 'Tax number (AFM)', status: 'missing' },
  ],
  onUpload: (id, files) => upload(id, files),
})
```

## Props

| Prop        | Type                  | Default   | Description                                                      |
| ----------- | --------------------- | --------- | ---------------------------------------------------------------- |
| `documents` | `ChecklistDocument[]` | –         | `{ id, name, description?, status, file?, expires?, comment? }`. |
| `label`     | `string`              | –         | The heading.                                                     |
| `onUpload`  | `(id, files) => void` | –         | Shows Upload on missing and rejected rows.                       |
| `accept`    | `string`              | –         | File types for the upload.                                       |
| `warnDays`  | `number`              | `30`      | Days before expiry when a row warns.                             |
| `locale`    | `string`              | `"en-GB"` | Formats dates.                                                   |

## Notes

- Every state is a word with its icon: Missing, Uploaded, In review (orange), Verified (green), Rejected (red). The bar at the top counts verified documents.
- Expiry reads "Valid until…", "Expires 11 Nov 2026, in 20 days" in orange within `warnDays`, or "Expired…" in red, from the viewer's today.
- A reviewer note sits under its row; on a rejected document it is tinted red.
