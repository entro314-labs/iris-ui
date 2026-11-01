# ConflictResolver

Resolves two versions of the same text that collided, yours and theirs on disk, with a recommended way out, the diff and both texts on tabs, and the three ways out.

## When to use

- A save could not be merged because the file changed underneath, often because an agent wrote it while a person was editing.
- It renders inline. To interrupt a save, put it in a `Dialog` and give the dialog the title; leave `title` out then.
- Not for approving an agent's write before it happens; use `ChangeApproval`. Not for a diff alone; use `DiffViewer`.

## Usage

```js
const { Dialog, DialogContent, ConflictResolver } = window.Iris;

h(
  Dialog,
  { open, onOpenChange: setOpen },
  h(
    DialogContent,
    { title: "This document changed while you were editing", style: { width: "min(calc(100vw - 32px), 600px)" } },
    h(ConflictResolver, {
      theirs: onDisk,
      yours: editorText,
      path: "docs/roadmap.md",
      onKeepMine: () => save(editorText, { force: true }),
      onTakeTheirs: () => reload(onDisk),
      onKeepEditing: () => setOpen(false),
    }),
  ),
);
```

## Props

| Prop            | Type                              | Default             | Description                                                                                                                                                                                                          |
| --------------- | --------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `theirs`        | `string`                          | notdocs Roadmap     | The version on disk now. The diff runs from it to `yours`, so red is what keeping yours removes.                                                                                                                     |
| `yours`         | `string`                          | your edit of it     | Your version, as it would be written.                                                                                                                                                                                |
| `path`          | `string`                          | `"docs/roadmap.md"` | Shown over the diff.                                                                                                                                                                                                 |
| `title`         | `string`                          | —                   | A heading over the resolver, for inline use.                                                                                                                                                                         |
| `description`   | `string`                          | —                   | A line under the heading.                                                                                                                                                                                            |
| `onKeepMine`    | `() => void`                      | —                   | Keep your version and overwrite the file.                                                                                                                                                                            |
| `onTakeTheirs`  | `() => void`                      | —                   | Take the file's version and drop your edits.                                                                                                                                                                         |
| `onKeepEditing` | `() => void`                      | —                   | Go back to editing with both versions known.                                                                                                                                                                         |
| `busy`          | `boolean`                         | `false`             | A choice is being saved: the actions are disabled and the primary one shows its spinner.                                                                                                                             |
| `labels`        | `Partial<ConflictResolverLabels>` | English             | The question, the alternative and chosen labels, confidence names, the explanations, the actions and the tab names. `confidence`, `explain` and `actions` are replaced whole, so pass every key of one you override. |
| `className`     | `string`                          | —                   | Extra classes on the resolver.                                                                                                                                                                                       |

`recommendResolution(added, removed, colliding)` is exported on `window.Iris` as a pure function returning `{ way: "mine" | "theirs" | "edit", confidence: 1 | 2 | 3 }`. Yours wins when it mostly adds and at most one part collides; theirs when yours would remove much more than it adds; keep editing when both sides added and removed 5 lines or more. Colliding parts are the changes that both remove and add lines.

## Notes

- The recommendation shows three bars and names its confidence (High confidence, Likely, Needs review) in words, so it does not rest on colour. It says how lopsided the numbers are, not which text is better.
- The ways out sit in a `RecommendationCard`: the recommended one is its accent action with its explanation, and the other two wait under Alternatives with their own explanations; picking one promotes it, and its action calls the matching handler.
- Tabs are Iris `Tabs` (Radix, arrow keys move between them). The two plain texts scroll inside a focusable block. The diff is `DiffViewer`.
- Reads `--green`, `--orange`, `--ink-2`, `--line-strong` for the bars, plus what `DiffViewer`, `Tabs` and `Button` read.
