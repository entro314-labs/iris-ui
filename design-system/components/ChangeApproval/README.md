# ChangeApproval

Approves an agent's write before it happens, showing the change itself: the properties that move and a body diff whose changes can each be kept or left out.

## When to use

- An agent (over MCP, a CLI or a chat) wants to update a document, and a person signs off first.
- The person may take part of the change: each body change is a toggle, and Approve becomes "Apply N changes" when some are left out.
- With `review`, the person gives each change a verdict (Accept or Reject, by pointer or keyboard) and then applies once. Use it when changes deserve a deliberate look one by one rather than an opt-out.
- With `writing`, the card can show the agent's edit while it is still being written; the answers wait until it is done.
- Not for asking an agent's questions before it starts; use `ApprovalCard`, the question-by-question wizard. Not for showing a diff alone; use `DiffViewer`. Not for an edit that spans several files; use `ChangesetReview`.

## Usage

```js
const { ChangeApproval } = window.Iris

h(ChangeApproval, {
  title: 'Update Add login',
  actor: 'claude-code@agent',
  path: 'tasks/add-login.md',
  before: lastRead,
  after: proposed,
  properties: [{ key: 'status', from: 'doing', to: 'review' }],
  status, // leave it out to let the card show the outcome of the press
  onApprove: (kept, body) => write(body),
  onDeny: () => tellAgent('denied'),
})

// Review each change, then apply the accepted ones.
h(ChangeApproval, { title, actor, path, before: lastRead, after: proposed, review: true, onApprove, onDeny })
```

## Props

| Prop         | Type                                                       | Default                | Description                                                                                                                       |
| ------------ | ---------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `title`      | `string`                                                   | `"Update Add login"`   | What the agent wants to do.                                                                                                       |
| `actor`      | `string`                                                   | `"claude-code@agent"`  | Who proposes the write.                                                                                                           |
| `path`       | `string`                                                   | `"tasks/add-login.md"` | The file the write touches.                                                                                                       |
| `before`     | `string`                                                   | demo task body         | The body as the agent last read it. `""` for a new document; `""` for both texts when only properties change.                     |
| `after`      | `string`                                                   | demo task body         | The body the agent proposes.                                                                                                      |
| `properties` | `{ key: string; from?: string; to?: string }[]`            | status and reviewer    | Shown as "key: old → new" with the old value struck through. No `from` is a new property; no `to` removes it.                     |
| `status`     | `"approved" \| "denied" \| "edited" \| "error" \| "stale"` | —                      | The outcome. Without it the card shows the outcome of the last press.                                                             |
| `review`     | `boolean`                                                  | `false`                | Each body change gets Accept and Reject; the footer counts down, then offers Apply N changes or Discard all.                      |
| `writing`    | `boolean`                                                  | `false`                | The agent is still writing: the diff follows `after` as it grows, the footer reads "Writing changes", answers wait.               |
| `onApprove`  | `(kept: number[], body: string) => void`                   | —                      | The kept change indices and the body rebuilt from them (`after` when all are kept).                                               |
| `onDeny`     | `() => void`                                               | —                      | Called on Deny.                                                                                                                   |
| `labels`     | `Partial<ChangeApprovalLabels>`                            | English                | Button text, the footer counts (`kept`, `left`, `decided`), `acceptAll`, `rejectAll`, `discard`, `writing` and the outcome pills. |
| `className`  | `string`                                                   | —                      | Extra classes on the card.                                                                                                        |

## Notes

- The outcome is a `StatusPill` with its own glyph per state (approved and applied with edits green, denied neutral, error red, changed underneath orange), announced through `role="status"`.
- Toggles appear when the body has more than one change; with a single change, leaving it out is the same as Deny. Approve is disabled when every change is left out. Property changes are all or nothing.
- Old values sit in `del` and new ones in `ins`, with hidden "from" and "to" words for screen readers. The diff is `DiffViewer`; its notes on keyboard and screen readers apply.
- Review mode: the footer shows one dash per change (green accepted, grey rejected, faint pending) beside "2 of 3 left to review", then "2 accepted · 1 rejected". Reject all and Accept all settle every change still pending; once none is, Reject all leaves and the primary button's label morphs to "Apply 2 changes" with an Enter hint, or "Discard all" when nothing was accepted. Enter applies from anywhere in the card except a control that takes the key itself. Apply calls `onApprove` with the accepted indices (outcome "approved" when all were, "applied with edits" otherwise); Discard all calls `onDeny`. Once answered, rejected changes stay dimmed in the diff. Review mode with a properties-only write behaves like the default. The diff's own review keys are in `DiffViewer`.
- Motion: the footer crossfades from the buttons to the pill, the status line slides between counts, and the primary button springs to its new label's width; instant under reduced motion.
