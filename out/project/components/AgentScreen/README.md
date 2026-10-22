# AgentScreen

A framed capture of an agent's live screen that opens into a full-page viewer where you can teach the agent a task and record it.

## When to use
- Show what a computer-use or browser agent is doing right now, with a way to take a closer look.
- Let a person demonstrate a task ("Teach a task") while the agent's screen is visible, with a running recording timer.
- Use `variant="Loading"` while the stream is still connecting.
- Not for static screenshots or media galleries — use a plain image in a `Card`. Not for step-by-step progress text — use `TaskRows` or `ThinkingState`.

## Usage
```js
const { AgentScreen } = window.Arcade;

h(AgentScreen, {
  agentName: 'Research agent',
  streamSrc: '/streams/research-agent.webp', // image or video URL
});

h(AgentScreen, { agentName: 'Research agent', variant: 'Loading' });
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `agentName` | `string` | `"Agent"` | Shown under the card ("Research agent's screen") and in the viewer's title bar. |
| `streamSrc` | `string` | `"/agent-desktop.webp"` | Image or video URL for the screen. A URL ending in `.mp4`, `.webm`, `.mov` or `.m4v` renders a muted, looping `<video>`; anything else renders an `<img>`. |
| `variant` | `"Working" \| "Loading"` | Working | `Loading` shows a black "Connecting to agent's screen" spinner and disables opening the viewer. |

## Notes
- Always pass `streamSrc`. The default points at `/agent-desktop.webp`, an asset that ships with the beautiful-ui site, not with Arcade, so it renders a broken image. An empty string shows a built-in faux browser window in the card, but the expanded viewer still renders an `<img>` with an empty `src`.
- The built-in faux window prints the third-party URL `hunter.io/try/search/ugly.cash` in its address bar. Pass your own `streamSrc` rather than relying on it.
- Clicking the card (or its hover "Open" button) opens a modal viewer portaled to `document.body` (`role="dialog"`, `aria-modal`). Esc or the backdrop collapses it, and page scroll is locked while it is open.
- "Teach a task" starts recording with a red mm:ss timer. Recording keeps running after the viewer collapses and stops with "End".
- The card is 340px wide at most. The aspect ratio is fixed at 2964:1856, and the media is cropped with `object-cover`.
- Reads `--inset`, `--surface`, `--line`, `--red`, `--red-tint` and the `shadow-card`/`shadow-raised` shadows. The loading screen and cursor use fixed black and white in both themes.
- Under reduced motion, the bundle's global rule cuts the animations and transitions to near zero.

Source: beautiful-ui `components/primitives/AgentScreen.tsx`
