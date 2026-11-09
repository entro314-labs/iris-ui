# TearButton

A ticket whose stub you tear off to confirm a destructive step; let go early and the stub swings back, and Enter or Space tears it from the keyboard.

## When to use

- A destructive or hard to undo action where the consequence is already on screen and a stray tap must not count: deleting a project, revoking a token.
- When the confirmation can be a moment of its own, on a settings page or a danger zone.
- For the same job in a compact button, use `HoldToConfirm`; inline with a confirm prompt and undo, `ConfirmMorph`; when people need to read the consequences first, `AlertDialog`.

## Usage

```js
const { TearButton } = window.Iris

h(TearButton, {
  label: 'Delete blog',
  description: 'Tear off the stub to confirm',
  confirmedLabel: 'Project deleted',
  tone: 'danger',
  onConfirm: () => deleteProject('blog'),
})
```

## Props

| Prop                   | Type                                | Default                          | Description                                                                   |
| ---------------------- | ----------------------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| `label`                | `string`                            | –                                | The action. Also names the stub for assistive technology, with `description`. |
| `onConfirm`            | `() => void`                        | –                                | Called once when the stub comes away.                                         |
| `description`          | `string`                            | `"Tear off the stub to confirm"` | The line under the label.                                                     |
| `stubLabel`            | `string`                            | `"Tear"`                         | The word on the stub.                                                         |
| `confirmedLabel`       | `string`                            | `"Done"`                         | Replaces the label once the stub comes away; say what happened.               |
| `confirmedDescription` | `string`                            | –                                | The line under `confirmedLabel`.                                              |
| `resetAfter`           | `number`                            | –                                | Prints a fresh stub this many ms after confirming. Leave it out to stay torn. |
| `icon`                 | `ReactNode`                         | trash can                        | Shown in the round chip until the stub is torn, then a check.                 |
| `tone`                 | `"neutral" \| "accent" \| "danger"` | `"neutral"`                      | Paper fill: ink, accent, or red for an irreversible action.                   |
| `className`            | `string`                            | –                                | Extra classes on the ticket.                                                  |

## Notes

- The ticket is 312 by 64 px, a pill with notches cut where the perforation meets its edges. Drag the stub away from the ticket: it swings about the foot of the perforation, which gives hole by hole (each hole holds, then slips) with a light haptic tick per hole on phones. Pushing it back into the ticket only gives a little. Let go short of the end and it springs back; pull it through and it comes away with the swing and throw it had, falls and fades.
- The swing, the tear and the fall are a small simulation on `requestAnimationFrame` at a fixed step.
- The stub is a `button` named `label: description`; Enter or Space tears it hole by hole on its own. Focus stays on the ticket while the stub is gone and moves to the fresh stub when `resetAfter` prints one. A polite live region announces `confirmedLabel`.
- Reduced motion: the stub comes away at once and fades instead of falling, and let go early it snaps home without swinging. Dragging still follows the hand.
- Paper fills read `--ink`/`--page`, `--accent`/`--on-accent` or `--red`/`--on-status`; the chip and perforation mix the paper's text colour. Also `--radius-button`, `--duration-standard`, `--ease-standard`.
