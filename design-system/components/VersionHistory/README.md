# VersionHistory

The saved versions of a document, newest first, each with its author, time, message and `+N −M`, opening into its diff and restorable after a confirm in place.

## When to use

- The history of one document that people and agents both write, where any version can be put back.
- Checking what a single save did before restoring it.
- Use `Timeline` for an activity feed across many things, grouped by day, where rows are events rather than versions of one text. Use `DiffViewer` alone for one diff.

## Usage

```js
const { VersionHistory } = window.Iris;

h(VersionHistory, {
  now: Date.now(),
  path: "docs/specs/search.md",
  versions: [
    {
      id: "v4",
      actor: "claude-code@agent",
      at: "2026-10-22T09:29:00Z",
      message: "Add body text match",
      before: v3,
      after: v4,
    },
    {
      id: "v3",
      actor: "Stelios Antoniou",
      at: "2026-10-22T06:41:00Z",
      message: "Set a latency target",
      getDiff: () => diffFromServer("v3"),
    },
  ],
  onRestore: (id) => restoreVersion(id),
});
```

## Props

| Prop              | Type                                                                                                                                  | Default             | Description                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `versions`        | `{ id: string; actor: string; at: string \| number; message: string; before?: string; after?: string; getDiff?: () => DiffLine[] }[]` | required            | Versions in any order. `actor` is a person's name or an agent as `name@agent`. Give `before` and `after`, or `getDiff`. |
| `now`             | `number`                                                                                                                              | required            | Reference time for relative labels, in epoch milliseconds. Pass a ticking clock to keep them fresh.                     |
| `currentId`       | `string`                                                                                                                              | the newest          | The version on screen now; it shows "Current" instead of Restore.                                                       |
| `path`            | `string`                                                                                                                              | —                   | Document path or title shown over each diff.                                                                            |
| `defaultExpanded` | `string[]`                                                                                                                            | `[]`                | Rows open at first.                                                                                                     |
| `onRestore`       | `(id: string) => void \| Promise<unknown>`                                                                                            | —                   | Puts the document back to a version. A promise shows the pending face until it settles. Without it there is no Restore. |
| `label`           | `string`                                                                                                                              | `"Version history"` | Accessible name for the list.                                                                                           |
| `labels`          | `Partial<{ current; restore; restorePrompt; restoring; restored }>`                                                                   | English             | Text on the rows and the Restore control.                                                                               |
| `className`       | `string`                                                                                                                              | —                   | Extra classes on the list.                                                                                              |

## Notes

- Each row is a button with `aria-expanded` that opens its diff (`DiffViewer`), which is rendered only once opened. Versions given as `before` and `after` are diffed up front for their `+N −M`; a `getDiff` version is read the first time its row opens, and shows its count from then on. A version with neither does not open.
- Restore is `ConfirmMorph` in its neutral tone: a press asks "Restore this version?" in place, Escape or an outside press cancels.
- Avatars show initials and are hidden from assistive technology, since the name sits beside them. Agents (`name@agent`) get initials from the words of their name (`claude-code@agent` reads CC), an accent tint and a monospace name, so they read apart from people without relying on colour.
- Relative times run to "4 days ago", then a date such as "15 Oct 2026" (UTC). The `time` element carries the exact ISO time.
- Motion: an opened row grows to its diff and the chevron turns; both are instant under reduced motion.
