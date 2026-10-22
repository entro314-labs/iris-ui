# ChatComposer

A compact, fixed-height chat panel with context tabs, a user prompt, labelled agent replies and a composer.

## When to use
- Embed a small assistant panel in a side rail or a dashboard tile, where a few labelled reply sections ("Usage data · Billing export for 4s") explain what the agent did.
- Demonstrate an agent's reply sequence: after a send, the bubble appears and the two replies resolve one after another.
- Not for a full conversation thread with history — use `ChatThread` (or arc's `ArcChatComposer` for the matching input). Not for a standalone input with @ sources, / commands and a model picker — use `PromptBar`.

## Usage
```js
const { ChatComposer } = window.Arcade;

h(ChatComposer, {
  suggestions: ['Usage', 'Billing'],
  labels: { initialPrompt: 'Compare seat usage to last quarter', placeholder: 'Ask or tag a workspace with @' },
  messages: [
    { label: 'Usage data', sub: 'Billing export', time: '4s', body: 'Pulled 90 days of seat usage across 38 workspaces.' },
    { label: 'Comparison', sub: 'Trend detection', time: '2s', body: 'Active seats are up 12%, led by the support team.' },
  ],
  onSend: (text) => ask(text),
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `messages` | `{ label: string; sub: string; time: string; body: string }[]` | 2 demo replies | Scripted agent replies. Only the first two are rendered. `label`, `sub` and `time` form the header line ("label sub for time"). |
| `suggestions` | `string[]` | `["Flavors", "Suppliers"]` | Header tabs. The first is selected initially. Tabs are visual only and do not filter the replies. |
| `labels` | `Partial<{ initialPrompt: string; placeholder: string }>` | demo copy | `initialPrompt` fills the first user bubble, and `placeholder` is the composer placeholder. |
| `onSend` | `(text: string) => void` | — | Fired with the trimmed prompt on Enter or on the send button. |
| `variant` | `string` | — | Accepted for gallery parity. It has no effect. |

## Notes
- The panel is 288px tall and at most 380px wide, and the thread scrolls inside it. It opens in the finished state, showing the initial prompt and both replies.
- Sending replaces the bubble text and replays the same scripted replies. Wire `onSend` to your own backend and update `messages` to show real output.
- The header icon buttons (new, history, more) are decorative and all share `aria-label="Action"`. Give them real labels and handlers if you ship them.
- The send button is disabled until the field has text. Reads `--surface`, `--field`, `--line`, `--line-strong`, `--ink`, `--ink-2` and `--ink-3`.
- This is beautiful-ui's chat panel. arc-library's composer is exported as `ArcChatComposer`.

Source: beautiful-ui `components/primitives/ChatComposer.tsx`
