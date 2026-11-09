# StatusIsland

A pill that reports background work in progress, reshaping itself as tasks start, progress and finish, and opening into a list of everything in flight on hover, focus or tap.

## When to use

- Work the product runs in the background and the person keeps an eye on: backups, restores, exports, uploads, syncs, each with its own progress and outcome.
- One place, anchored in the layout (a header, the foot of a canvas), that stays as long as anything is running.
- Not for one-off results of what someone just did, such as "Saved" or a delete with Undo: use **ToastStack**, which raises and times out toasts from anywhere through a hook. The island is a controlled list you own, shows live progress with a percentage, and condenses everything to a single pill. Use **StatusPill** for the static state of one record and **TaskRows** for an agent's steps on the page.

## Usage

```js
const { StatusIsland } = window.Iris

h(StatusIsland, {
  tasks: [
    {
      id: 'restore',
      status: 'error',
      label: 'Restore failed',
      detail: 'shop',
      action: { label: 'Retry', onClick: retry },
    },
    { id: 'backup', status: 'running', label: 'Backing up myroomie', detail: '6.8 GiB', progress: 0.42 },
  ],
  onDismiss: (id) => setTasks((list) => list.filter((task) => task.id !== id)),
})
```

## Props

| Prop           | Type                   | Default      | Description                                                                                                         |
| -------------- | ---------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------- |
| `tasks`        | `StatusIslandTask[]`   | — (required) | Work in flight, oldest first. The closed island shows the newest; up to two more peek out behind it.                |
| `onDismiss`    | `(id: string) => void` | —            | Called when a done task has been on screen for `dismissAfter`. Remove it from `tasks`; without it, done tasks stay. |
| `dismissAfter` | `number`               | `4000`       | Milliseconds a done task stays. The clock pauses while the island is open and restarts when it closes.              |
| `className`    | `string`               | —            | Extra class on the root.                                                                                            |

`StatusIslandTask`: `id`, `label` (what is happening), `detail` (dimmed after the label), `status` (`"running"`, `"done"` or `"error"`), `progress` (0–1 while running; leave it out for work of unknown length, which spins), `action` (`{ label, onClick }`, such as Undo, Open or Retry).

## Notes

- The closed island is one button that opens the list; Tab opens it and moves focus into the list, a tap opens it, and Escape closes it and returns focus to the pill. A mouse opens it on hover; a tap elsewhere closes it. Actions are real buttons in the open list and a label on the closed pill.
- New tasks and status changes are announced politely in a live region; progress ticks are not. Status is never colour alone: each state has its own icon and the label says what happened.
- The island morphs between pill and list on the `morph` spring, and swapped content rises and unblurs. Reduced motion keeps the fades and drops the movement, blur and shape morph.
- Reads `surface`, `shadow-overlay`, `shadow-card` (the tasks behind), `ink`, `ink-2`, `hover` (the action label), `accent` (progress), `green`, `red` and `--focus-outline`. Uses `Button`, `ProgressRing` and `SlotText`.
