# MemoryPanel

A chat beside what the assistant remembers: replies say when they keep a fact, a newer fact strikes the old one through and takes its place, and every fact can be edited, forgotten with an Undo, or switched off.

## When to use

- An assistant that keeps facts about a person across chats, where the person should see what is kept and correct it.
- Showing, in the moment, that a message changed what the assistant knows ("Memory updated · Lives in Athens for the semester").
- Use `ContextCards` for documents retrieved for one answer, not facts about the person. Use `KeyValueEditor` for settings that are not learned from conversation.

## Usage

```js
const { MemoryPanel } = window.Iris

h(MemoryPanel, {
  title: 'Chat',
  greeting: 'Hi Dafni. Tell me what is new, and I will keep what matters.',
  memories: [
    { id: 'city', text: 'Lives in Patras', group: 'Personal', saved: '3 Aug' },
    { id: 'helps', text: 'Headphones, a quiet room, the window open', group: 'What helps', saved: '12 Sep' },
  ],
  suggestions: ['I moved to Athens for the semester'],
  remember: async (text, memories) => {
    const res = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ text, memories }) })
    return res.json() // { reply, memory?: { text, group, replaces? } }
  },
  onMemoriesChange: (memories) => saveMemories(memories),
})
```

## Props

| Prop               | Type                                                           | Default         | Description                                                                                                               |
| ------------------ | -------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `title`            | `string`                                                       | `"Chat"`        | Heading over the chat and the chat section's accessible name.                                                             |
| `memories`         | `{ id: string; text: string; group: string; saved: string }[]` | 5 demo facts    | What the assistant remembers at mount. `saved` is a date in words; groups show in order of first appearance.              |
| `greeting`         | `string`                                                       | demo greeting   | The assistant's first message.                                                                                            |
| `suggestions`      | `string[]`                                                     | 4 demo messages | One-tap replies, three at a time; each disappears once sent.                                                              |
| `remember`         | `(text, memories) => MemoryChange \| Promise<MemoryChange>`    | demo replies    | Answers a message and decides what to keep. `MemoryChange` is `{ reply: string; memory?: { text; group; replaces? } }`.   |
| `onMemoriesChange` | `(memories: MemoryItem[]) => void`                             | —               | Called with the full list after a save, replacement, edit, forget or undo.                                                |
| `labels`           | `Partial<MemoryPanelLabels>`                                   | English         | Every word on the panel, including the reply shown while memory is off (`offReply`) and when `remember` fails (`failed`). |
| `className`        | `string`                                                       | —               | Extra classes on the card.                                                                                                |

## Notes

- `replaces` names the id of an older fact: it is struck through, the new fact slides in beneath it, and the old one folds away a moment later. Without `replaces` the fact is added to its group. New facts carry a green tint and a check ("Just saved") for a few seconds.
- While `remember` is pending the chat shows a shimmering "Thinking" line and the composer and suggestions are disabled; a thrown or rejected call answers with the `failed` label. While memory is switched off, `remember` is not called, nothing is kept, and the list dims.
- The panel takes its two-column layout from its own width (a container query at 36rem), so it stacks the memory list under the chat in narrow spaces.
- Keyboard: Edit opens the fact in place (Enter saves, Escape cancels, focus returns to Edit). Forget moves focus to Undo, and Undo moves it back to the restored fact. "Saved to memory" under a reply lights the fact and scrolls it into view. Undo lives in a polite live region.
- Motion: replies type out a word at a time, rows grow in and fold out on a spring, and the strike sweeps left to right. Under reduced motion replies appear whole, rows and strikes change in place, and the replaced fact leaves at once.
- Reads `--surface`, `--canvas`, `--field`, `--hover`, `--hover-2`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--green` and `--green-tint`, plus the `Button`, `Switch` and `TextShimmer` tokens.
