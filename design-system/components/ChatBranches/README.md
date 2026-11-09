# ChatBranches

A conversation whose messages can be edited into new branches, with a pager under each forked message and a rail that maps every branch and jumps to any of them.

## When to use

- An assistant chat where editing a sent message keeps the earlier answer as another version instead of overwriting it.
- Comparing alternatives side by side in one thread: a shorter draft, a different angle, a different brief.
- Use `VersionHistory` for saved versions of one document with diffs and restore. Use `ChatThread` for conversations between people.

## Usage

```js
const { ChatBranches } = window.Iris

h(ChatBranches, {
  title: 'Q3 launch post',
  messages: [
    { id: 'u1', role: 'user', text: 'Write a LinkedIn post about our Q3 launch.' },
    { id: 'a1', role: 'assistant', parent: 'u1', text: draftA },
    { id: 'u2', role: 'user', parent: 'a1', text: 'Make it shorter.' },
    { id: 'a2', role: 'assistant', parent: 'u2', text: draftB },
    { id: 'u2b', role: 'user', parent: 'a1', text: 'Lead with the review flow.' },
    { id: 'a2b', role: 'assistant', parent: 'u2b', text: draftC },
  ],
  reply: async (prompt) => (await generate(prompt)).text,
})
```

Messages that share a `parent` are versions of one another. The first child of each message is the branch shown first; messages without a `parent` are versions of the opening message.

## Props

| Prop        | Type                                                                           | Default                     | Description                                                                                                  |
| ----------- | ------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `title`     | `string`                                                                       | `"Q3 launch post"`          | Header text.                                                                                                 |
| `messages`  | `{ id: string; role: 'user' \| 'assistant'; text: string; parent?: string }[]` | a Polaris brief, 3 branches | Every message on every branch, read once at mount.                                                           |
| `reply`     | `(prompt: string) => string \| Promise<string>`                                | demo reply                  | Answers an edited message. The reply shows a thinking line until it settles, then types out.                 |
| `labels`    | `Partial<ChatBranchesLabels>`                                                  | English                     | Every word on the card: branch count, pager and edit names, the edit hint, the thinking and failure replies. |
| `className` | `string`                                                                       | —                           | Extra classes on the card.                                                                                   |

## Notes

- Editing: Edit (shown on hover, always on touch) turns your message into a text box. Enter or Send adds the edit as a new version beside the old one and follows it; Escape or Cancel closes the box and returns focus to Edit. An unchanged or empty edit does nothing. A thrown or rejected `reply` answers with the `failed` label.
- Pager: previous and next step through a message's versions, `2/3` between them. Focus follows the arrow into the message that replaces it, or the other arrow at either end.
- Rail: each message is a point (replies filled), the branch on screen is drawn in `accent` and its points carry `aria-current="step"`. Points are buttons named by their role and the start of their text; hovering or focusing one lights its message if it is on screen and shows a tooltip with the whole text. The rail scrolls when a tree is too wide for it.
- Motion: switching branch slides the messages the way the branch lies on the rail, new edges draw in, and the hovered point grows. Under reduced motion messages cross-fade, the rail changes in place and replies appear whole.
- Reads `--surface`, `--canvas`, `--hover`, `--hover-2`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-strong` and `--accent`, plus the `Button`, `Tooltip` and `TextShimmer` tokens.
