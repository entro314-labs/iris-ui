# StatusMark

An icon-sized mark for where a job stands that morphs between states: dashes for pending, a turning or filling arc while running, a ring with a drawn check or cross when it ends.

## When to use

- The leading glyph of a job, task or backup row whose state changes in front of the reader: pending, running, done, failed, cancelled.
- Inside a `StatusPill` (`icon`) or beside a row title, so the shape changes with the word.
- Not for a bare wait with no before and after; use `Spinner`. Not when a count or step number belongs inside the ring; use `ProgressRing`. Not as the label of a state on its own; use `StatusPill`, which carries the word.

## Usage

```js
const { StatusMark, StatusPill } = window.Iris

h(StatusMark, { status: 'running', progress: 0.4 })
h('div', null, h(StatusMark, { status: 'done', label: false }), ' Nightly backup · Completed')
h(StatusPill, { tone: 'green', icon: h(StatusMark, { status: 'done', size: 12, label: false }) }, 'Completed')
```

## Props

| Prop       | Type                                                          | Default     | Description                                                                          |
| ---------- | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------ |
| `status`   | `"pending" \| "running" \| "done" \| "failed" \| "cancelled"` | `"pending"` | The state shown.                                                                     |
| `progress` | `number`                                                      | –           | Share done from 0 to 1 while running; without it an arc turns.                       |
| `label`    | `string \| false`                                             | state word  | Read by screen readers in place of the state word. `false` hides the mark from them. |
| `size`     | `number`                                                      | `20`        | Width and height in px.                                                              |

## Notes

- How it relates: `Spinner` only turns and `ProgressRing` frames a number, while StatusMark carries one job through its whole life in one glyph and morphs between the steps. `StatusPill` names the state; StatusMark can be its icon.
- Colour follows the state: `accent` while running, `green` done, `red` failed, `ink-3` pending and cancelled. The shape always differs too (dashes, arc, check, cross), since `ink-3` is below 4.5:1 and colour never carries the state alone.
- It is `role="img"` named by the state word, plus the percentage when `progress` is set ("In progress, 40%"). It is not a live region: a list of twenty marks would talk over itself. When a change must be announced, put the mark's row in a `role="status"` region or announce it the way `StatusButton` does.
- Motion: the dashes stretch into an arc and close into a ring over `standard` on the `inOut` curve; the arc turns once every 1.1s; the check or cross draws after the ring closes and erases at once when it leaves. Interrupted changes carry on from where they are.
- Reduced motion: the arc holds still and breathes in opacity, the ring changes shape at once, and the check or cross fades in instead of drawing.
