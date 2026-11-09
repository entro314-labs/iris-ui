# SlideToConfirm

A pill track with a handle to drag to its end for a deliberate step; short of the end it springs back, and arrow keys, End or Enter drive it from the keyboard.

## When to use

- A step that should not happen by a stray tap but is not destructive enough for a dialog: restoring a backup, going live, starting a migration.
- Touch-first surfaces, where a slide is a natural gesture.
- Not for everyday actions; use `Button`. For a destructive action confirmed in place, `HoldToConfirm` or `ConfirmMorph`; with the consequences spelled out, `AlertDialog`.

## Usage

```js
const { SlideToConfirm } = window.Iris

h(SlideToConfirm, { label: 'Slide to restore backup', confirmedLabel: 'Restoring', onConfirm: restore })

// Return a promise to wait on the work: a spinner holds the handle at the end until it settles.
h(SlideToConfirm, {
  label: 'Slide to rotate credentials',
  confirmedLabel: 'Credentials rotated',
  errorLabel: 'Rotation failed, try again',
  onConfirm: () => rotateCredentials(project.id),
})

// A step people repeat: name the work while it runs, then return to the start.
h(SlideToConfirm, {
  label: 'Slide to back up shop',
  pendingLabel: 'Backing up',
  confirmedLabel: 'Backup completed',
  resetAfter: 2400,
  onConfirm: () => backUp('shop'),
})
```

## Props

| Prop             | Type                                 | Default                    | Description                                                                                                                       |
| ---------------- | ------------------------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `label`          | `string`                             | –                          | The instruction and the action; also the handle's accessible name.                                                                |
| `confirmedLabel` | `string`                             | `"Done"`                   | Shown once the slide completes.                                                                                                   |
| `onConfirm`      | `() => void \| PromiseLike<unknown>` | –                          | Called once at the end of the track. Return a promise to show a pending spinner until it settles; a rejection shows `errorLabel`. |
| `pendingLabel`   | `string`                             | –                          | Replaces the instruction while the promise runs; leave it out to show only the spinner.                                           |
| `errorLabel`     | `string`                             | `"Failed, slide to retry"` | Shown after the promise rejects; say what to do next.                                                                             |
| `onError`        | `(reason: unknown) => void`          | –                          | Called with the rejection reason.                                                                                                 |
| `confirmed`      | `boolean`                            | –                          | Controls the done state; set it back to false to reset the track.                                                                 |
| `resetAfter`     | `number`                             | –                          | Returns the handle to the start this many ms after the done state. Ignored while `confirmed` is controlled.                       |
| `tone`           | `"neutral" \| "accent" \| "danger"`  | `"neutral"`                | Handle fill: ink (the primary action colour), accent, or red.                                                                     |
| `disabled`       | `boolean`                            | `false`                    | Dims the track and stops the handle.                                                                                              |

## Notes

- The handle is `role="slider"` with its position as a percentage. ← and → move it a tenth, Home returns it, Enter or End completes it.
- The track is the same pill tray as `SegmentedControl` (hover ground, hairline edge) with the handle lifted on `shadow-resting`; the instruction shimmers with `TextShimmer` and fades as the handle passes.
- Short of the end the handle springs back on the `smooth` spring, carrying a backward throw's velocity; pulling it back past the start squashes it against the wall. A tap on the handle nudges it toward the end and back, to show which way to slide. Reaching the end taps the haptic on phones. Reduced motion moves it without springs and skips the squash, the nudge and the shake.
- A returned promise holds the handle at the end with a `Spinner` and sets `aria-busy`; short waits still show it for 300 ms so it never flashes. With `pendingLabel` the track names the work, shimmering, in place of the instruction, and the live region reads it instead of "Working". On resolve the track takes the done state (or waits for `confirmed` when controlled); with `resetAfter` it rewinds on its own. On reject the track shakes, the handle turns red, `errorLabel` replaces the instruction in `red`, and the handle returns for another try. A polite live region announces working, done and failed.
- Reads `--hover`, `--line`, `--control-on`, `--ink`, `--page`, `--accent`, `--on-accent`, `--red`, `--on-status`, `--shadow-resting`, `--radius-button`.
