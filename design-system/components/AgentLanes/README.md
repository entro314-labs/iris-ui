# AgentLanes

A lead agent and the sub-agents it hands work to, as lanes on one clock: each step fills as a bar coloured by tool, dotted lines show the hand-off and the reports back, and the run can be played, paused, replayed or scrubbed.

## When to use

- Replaying a run where one agent split a question across parallel sub-agents, to show what ran at the same time and what each one found.
- Explaining where the time in a multi-agent run went.
- Use `AgentTrace` for one agent's steps in order, `TaskRows` for task status, and `Gantt` for scheduled work rather than a recorded run.

## Usage

```js
const { AgentLanes } = window.Iris

h(AgentLanes, {
  task: 'Should notdocs use CapyDB for the hosted index?',
  lanes: [
    {
      id: 'lead',
      name: 'Lead',
      steps: [
        { tool: 'think', label: 'Split the question', start: 0, end: 1.4 },
        { tool: 'write', label: 'Write the decision', start: 7.2, end: 9.8 },
      ],
    },
    {
      id: 'benchmarks',
      name: 'Benchmarks',
      summary: 'A cell wakes in 308 ms at p50',
      steps: [
        { tool: 'search', label: 'CapyDB published benchmarks', start: 1.6, end: 3.3, result: '6 benchmark tables' },
        { tool: 'read', label: 'Benchmarks reference', start: 3.3, end: 5.5, result: 'Wake p50 308 ms' },
      ],
    },
  ],
  answer: 'Use CapyDB. A cell wakes in 308 ms at p50.',
})
```

## Props

| Prop        | Type                        | Default                 | Description                                                                                                            |
| ----------- | --------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `task`      | `string`                    | a notdocs question      | The question the run answers, shown as the heading.                                                                    |
| `lanes`     | `AgentLane[]`               | a lead and 3 sub-agents | The first lane is the lead; the others are its sub-agents. Each is `{ id, name, steps, summary? }`.                    |
| `answer`    | `string`                    | demo answer             | The lead's answer, written out during its last step.                                                                   |
| `labels`    | `Partial<AgentLanesLabels>` | English                 | Every word on the card, including the status line pieces and the tool names (`tools: { think, search, read, write }`). |
| `className` | `string`                    | —                       | Extra classes on the card.                                                                                             |

A step is `{ tool: 'think' | 'search' | 'read' | 'write'; label: string; start: number; end: number; result?: string }`, with `start` and `end` in seconds from the start of the run. The lead's first step is where it hands off and its last step is where it writes; the connectors are drawn from those two.

## Notes

- The run starts the first time the card scrolls into view and pauses while it is off screen. Under reduced motion it shows the finished run instead; Play still replays it.
- Keyboard: the play button plays, pauses and replays; the scrubber is a range input (arrow keys step 0.1 s) with its focus ring on the knob; lane names are toggle buttons (`aria-pressed`) that choose the transcript below; each step bar is a button named by its tool and label, with a tooltip of its time and result.
- Tools are coloured with `series-1` to `series-4` (search, read, thinking, write) and always named beside the colour: in the legend, the tooltip, the button name and the transcript.
- The status line counts sub-agents still running ("2 agents working · 4.1s") and ends on "Done in 13.6s"; a finished sub-agent's name gets a green check and its `summary` shows over the transcript.
- Reads `--surface`, `--hover`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-soft`, `--line-strong`, `--accent`, `--green` and `--series-1` to `--series-4`, plus the `Button` and `Tooltip` tokens.
