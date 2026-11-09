# MessageQueue

A chat with an agent that keeps working while you type: Enter queues a follow-up, Cmd or Ctrl Enter interrupts and sends it now, and queued messages go in one by one as each run ends.

## When to use

- A coding or task agent whose runs take a while, where people think of the next instruction before the current one is done.
- Letting people reorder, edit, send now or drop what is waiting, and stop the agent without losing the queue.
- Use `AgentTrace` for the steps of one run in detail, and `PromptBar` or `ChatComposer` for a composer without a queue. Use `ChatThread` for conversations between people.

## Usage

```js
const { MessageQueue } = window.Iris

h(MessageQueue, {
  title: 'Add login',
  initialPrompt: 'Add login to the workspace',
  initialQueue: ['Also add a test for an expired session', 'Then move the task to review'],
  respond: (text) => ({
    steps: ['Reading the thread', 'Making the change', 'Running auth tests'],
    reply: 'Done. The auth tests pass.',
  }),
  stepMs: 1400,
})
```

`respond` is called when a message goes to the agent — sent while idle, taken from the queue, or sent now — and returns the steps to show while the agent works and the reply it ends with.

## Props

| Prop            | Type                                                   | Default                | Description                                                                      |
| --------------- | ------------------------------------------------------ | ---------------------- | -------------------------------------------------------------------------------- |
| `title`         | `string`                                               | `"Add login"`          | Header text: the task or thread the agent works on.                              |
| `initialPrompt` | `string`                                               | a notdocs task         | The message the agent is working on when the card mounts.                        |
| `initialQueue`  | `string[]`                                             | 2 follow-ups           | Follow-ups already waiting, in order.                                            |
| `respond`       | `(text: string) => { steps: string[]; reply: string }` | demo steps and replies | How the agent answers a message.                                                 |
| `stepMs`        | `number`                                               | `1700`                 | Milliseconds each step of a run shows for.                                       |
| `labels`        | `Partial<MessageQueueLabels>`                          | English                | Every word on the card: status, placeholders, button names, queue header, hints. |
| `className`     | `string`                                               | —                      | Extra classes on the card.                                                       |

## Notes

- Keyboard: Enter queues while the agent works and sends while it is idle; Cmd Enter (Ctrl Enter off Apple devices) stops the run and sends at once; Shift Enter adds a line. An Enter that confirms an input-method candidate never sends.
- Reordering: drag a row by its grip, or focus the grip and press the up and down arrows. Focus stays on the grip that moved, and a polite live region says the new position. Edit opens the row in place: Enter saves, Escape cancels, and both put focus back on Edit.
- Stopping the agent with queued messages pauses the queue ("Queue paused · Resume"); sending anything resumes it. Remove, Clear and Send now move keyboard focus to the composer, since the control pressed goes away.
- The next row in line shows the current run's progress as a hairline in `accent` along its bottom edge.
- Motion: entries rise in, the step line rolls to the next step, the queue opens and closes on a spring, and the send button morphs between send, queue and stop. Under reduced motion everything fades in place, the working dot holds still, and the thread scrolls without smoothing.
- Reads `--surface`, `--field`, `--hover`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--accent` and `--green`, plus the `Button` tokens.
