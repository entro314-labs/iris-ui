# CommentThread

A threaded discussion with nested replies, reactions, @mentions, inline edit and delete, and a resolve action that folds the thread into a chip.

## When to use
- Review comments anchored to an object: a design frame, a headline, a document section.
- When discussions need replies, mentions and a clear "resolved" end state.
- Use **ChatThread** for real-time messaging, and **Timeline** for a read-only log of activity.

## Usage
```js
const { CommentThread } = window.Arcade;

const me = { id: "ellen", name: "Ellen Park" };
h(CommentThread, {
  title: "Hero headline",
  currentUser: me,
  people: [me, maya, jonah],
  defaultComments: [
    { id: "c1", author: maya, createdAt: "2h", body: "Can we lead with the outcome?",
      replies: [{ id: "c2", author: jonah, createdAt: "1h", body: "Agree. @Ellen Park does it fit at tablet width?" }] }
  ],
  onCommentsChange: (next, event) => api.sync(event)
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `currentUser` | `{ id; name; avatar? }` | — (required) | The person writing; only their comments can be edited and deleted. |
| `comments` / `defaultComments` | `ThreadComment[]` | — / `[]` | `{ id; author; body; createdAt: display label; edited?; deleted?; reactions?: { emoji; users: id[] }[]; replies? }`. |
| `onCommentsChange` | `(comments, event) => void` | — | Full next tree plus what changed: `reply`, `edit`, `delete` or `react`. |
| `resolved` / `defaultResolved` / `onResolvedChange` | `boolean` / `boolean` / `(r) => void` | — / `false` | Resolving folds the thread into a chip that reopens it. |
| `title` | `ReactNode` | — | What the thread is about, shown in the header. |
| `people` | `CommentAuthor[]` | everyone in the thread | Who can be @mentioned. |
| `reactions` | `string[]` | six common emoji | Emoji offered by the picker. |
| `placeholder` | `string` | `"Reply, or @mention someone"` | Composer placeholder. |
| `maxDepth` | `number` | `2` | Deeper replies attach to the deepest allowed parent. |
| `nowLabel` | `string` | `"Just now"` | `createdAt` label for new comments. |
| `labels` | `CommentThreadLabels` | English | Every visible or announced word, for localisation. |

## Notes
- `body` is plain text; "@Full Name" mentions of known people are highlighted. The composer's mention list is a combobox/listbox with arrow keys, Enter to pick and Escape to close.
- A deleted comment that still has replies stays as a quiet placeholder. Replies collapse behind "Hide replies".
- Reaction counts roll and the thread morphs into its resolved chip; reduced motion swaps instantly.
- Forwards a ref to the root element.

Source: arc-library `registry/components/comment-thread`
