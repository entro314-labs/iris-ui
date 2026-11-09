# ChangesetReview

The files an agent changed in one edit, each accepted or rejected from its row, opening into its diff, with Accept all and Reject all for the rest.

## When to use

- A coding or docs agent edited several files and a person decides file by file which edits stay.
- Showing an agent's edit while it is still being written (`writing`), then letting the person review it.
- Not for a single document; use `ChangeApproval`, which also shows property changes and lets someone take part of a file. Not for showing one diff alone; use `DiffViewer`.

## Usage

```js
const { ChangesetReview } = window.Iris

h(ChangesetReview, {
  files: [
    { path: 'decisions/use-capydb-for-the-hosted-index.md', before: '', after: decision },
    { path: 'specs/search.md', before: specOnDisk, after: specProposed },
  ],
  writing: agentIsWriting,
  onDecision: (path, decision) => record(path, decision), // 'accepted' | 'rejected' | 'pending'
})
```

## Props

| Prop         | Type                                                                      | Default                       | Description                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `files`      | `{ path: string; before: string; after: string }[]`                       | a notdocs edit of three files | The files the agent edited, in the order it wrote them. `before: ""` marks a new file (New tag).                                                                        |
| `writing`    | `boolean`                                                                 | `false`                       | The agent is still writing: the title reads "Editing files", the last file stays open, decisions wait.                                                                  |
| `onDecision` | `(path: string, decision: "pending" \| "accepted" \| "rejected") => void` | —                             | Called on each Accept, Reject, Undo, and per file on Accept all and Reject all.                                                                                         |
| `labels`     | `Partial<ChangesetReviewLabels>`                                          | English                       | `changed(count)`, `writing`, `kept(kept, total)`, `acceptAll`, `rejectAll`, `accept(path)`, `reject(path)`, `undo(path)`, `accepted`, `rejected`, `created`, `waiting`. |
| `className`  | `string`                                                                  | —                             | Extra classes on the tray.                                                                                                                                              |

## Notes

- Layout: a `canvas` tray holds the title, the total `+N −M` and Reject all / Accept all; the files sit on a `surface` card inside it. Each row shows the path (folder in `ink-3`), a New tag for created files, its `+N −M`, a five-block bar of added against removed lines, and Reject and Accept. A decided row shows Accepted or Reverted with Undo; a reverted path is struck through.
- A pending row opens into its diff (a `DiffViewer` without its header, capped at 280px). Decided rows close and stop opening. While `writing`, only the file being written is open.
- Decisions are the component's own state, reported through `onDecision`; once every file has one, the title becomes "2 of 3 kept" and the bulk buttons leave.
- Keyboard and screen readers: each row's path is a button with `aria-expanded` and `aria-controls`; Reject, Accept and Undo are icon buttons named with the path ("Accept specs/search.md"). The pressed button leaves with its group, so focus moves to the button that replaces it (Undo after a decision, Accept after Undo), and after Accept all or Reject all to the first Undo; a pointer press moves it without a focus ring. The title is an `output`, so its changes are announced. Status words always sit beside the green and red.
- Motion: the title and row actions crossfade with a short blur, rows open on the shared collapse spring, and new rows grow in as files arrive; all instant under reduced motion.
- Reads `--canvas`, `--surface`, `--green`, `--green-tint`, `--red`, `--ink-*`, `--line-soft`, `--line-strong`, `--hover` and the `DiffViewer` tokens.
