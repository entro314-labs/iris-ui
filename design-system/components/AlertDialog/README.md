# AlertDialog

A modal question that has to be answered: a toned icon, the decision, its consequences and a named confirm that stays busy while async work runs; Escape cancels and focus starts on Cancel, or on the phrase field when there is one.

## When to use

- Before an action that is hard to undo or interrupts others: deleting a cell, restarting the pooler, revoking a key.
- When the person must decide before going on, and the decision fits in one sentence.
- Not for forms or longer tasks; use `Dialog`. For a destructive action confirmed in place, use `ConfirmMorph` or `HoldToConfirm`. For news that needs no answer, use `Alert` or a toast.

## Usage

```js
const { AlertDialog, Button } = window.Iris

h(AlertDialog, {
  tone: 'danger',
  trigger: h(Button, { variant: 'danger' }, 'Delete cell'),
  title: 'Delete the cell capy-eu-3?',
  description: 'Its 2 nodes and 41.7 GiB of data are removed. Backups are kept for 14 days.',
  confirmLabel: 'Delete cell',
  onConfirm: () => api.deleteCell('capy-eu-3'),
})
```

## Props

| Prop                                | Type                                                        | Default             | Description                                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`                             | `string`                                                    | –                   | The decision as a question.                                                                                                                     |
| `description`                       | `ReactNode`                                                 | –                   | What confirming does and whether it can be undone.                                                                                              |
| `confirmLabel`                      | `string`                                                    | –                   | The action named on its button ("Delete cell", not "OK").                                                                                       |
| `onConfirm`                         | `() => void \| Promise<void>`                               | –                   | A promise keeps the dialog open with the button busy; a rejection stays open and shows its message.                                             |
| `cancelLabel`                       | `string`                                                    | `"Cancel"`          | The safe answer, focused when the dialog opens without a `confirmPhrase`.                                                                       |
| `onCancel`                          | `() => void`                                                | –                   | Called on Cancel or Escape.                                                                                                                     |
| `confirmPhrase`                     | `string`                                                    | –                   | Text to type before the confirm button turns on, such as the cell's name; matched exactly. Its field takes focus on open; Enter in it confirms. |
| `confirmPhraseLabel`                | `string`                                                    | `Type … to confirm` | Label of that field.                                                                                                                            |
| `tone`                              | `"neutral" \| "info" \| "success" \| "warning" \| "danger"` | `"neutral"`         | Icon colour; `danger` also makes the confirm button the danger button.                                                                          |
| `icon`                              | `ReactNode \| false`                                        | tone icon           | Replaces the icon, or `false` to leave it out.                                                                                                  |
| `trigger`                           | `ReactNode`                                                 | –                   | The element that opens it.                                                                                                                      |
| `open / defaultOpen / onOpenChange` | `boolean` / `(open) => void`                                | –                   | Controlled or initial open state.                                                                                                               |
| `children`                          | `ReactNode`                                                 | –                   | Extra content above the buttons, such as the items affected.                                                                                    |

## Notes

- `role="alertdialog"`, titled and described by its copy. No close button and no dismiss on a press outside; Escape cancels, except while the confirm is busy.
- Focus moves to Cancel on open (with a ring only after keyboard use), or to the phrase field with `confirmPhrase`, since nothing happens until it is typed; it goes back to the trigger on close.
- Enters with the same rise and scale as `Dialog`; reduced motion fades only. On narrow screens the buttons stack full width.
