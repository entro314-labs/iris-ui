# ToastStack

A queue of short, typed toasts that rise from the bottom edge (or drop from the top), tuck behind each other, and fan out into a list on hover or focus.

## When to use

- Non-blocking results of what someone just did, when several can arrive close together: saves, exports, deletes with Undo.
- Long-running work that should morph in place from "loading" to its result.
- Not for a single fixed confirmation: `Toast` is lighter. Not for conditions that persist: use `Alert`.

## Usage

```js
const { ToastStackProvider, ToastStack, useToastStack } = window.Iris

// Any component rendered under ToastStackProvider can raise toasts.
function SaveButton() {
  const { toast, update } = useToastStack()
  return h(
    'button',
    {
      onClick: () => {
        const id = toast({ type: 'loading', title: 'Exporting 2,980 pageviews' })
        exportCsv().then(() => update(id, { type: 'success', title: 'Export ready' }))
      },
    },
    'Export CSV',
  )
}

h(ToastStackProvider, { duration: 5000 }, h(SaveButton), h(ToastStack, { position: 'bottom-right' }))
```

## Props

**ToastStackProvider**

| Prop       | Type        | Default | Description                                                                                        |
| ---------- | ----------- | ------- | -------------------------------------------------------------------------------------------------- |
| `children` | `ReactNode` | —       | Required. Scope of the queue; two providers never share toasts.                                    |
| `duration` | `number`    | `5000`  | Base lifetime in ms. Warnings and errors stay 1.6 times longer; loading toasts wait for an update. |
| `limit`    | `number`    | `12`    | Oldest toasts beyond this count are dropped.                                                       |

**ToastStack** (render once inside the provider)

| Prop            | Type                                                                                              | Default           | Description                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`      | `"bottom-right" \| "bottom-center" \| "bottom-left" \| "top-right" \| "top-center" \| "top-left"` | `"bottom-right"`  | Edge and corner of the window (or container). Top positions mirror the stack: new toasts drop in from the top edge and older ones tuck below. |
| `contained`     | `boolean`                                                                                         | `false`           | Pins the stack inside the nearest positioned ancestor instead of the window.                                                                  |
| `visibleToasts` | `number`                                                                                          | `3`               | How many show at once; older ones wait behind.                                                                                                |
| `hotkey`        | `boolean`                                                                                         | `true`            | Alt+T moves focus into the stack.                                                                                                             |
| `timerBar`      | `boolean`                                                                                         | `false`           | Draws a thin bar in the toast's status colour along its outer edge that drains as its time runs out; loading toasts have none.                |
| `label`         | `string`                                                                                          | `"Notifications"` | Accessible name of the region.                                                                                                                |
| `className`     | `string`                                                                                          | —                 | Extra class.                                                                                                                                  |

**useToastStack()** returns `{ toast, update, dismiss, count }` and must be called inside a `ToastStackProvider`; `count` is how many toasts are queued.

**Toast options** passed to `toast()`: `{ id?, type?: "success" \| "info" \| "warning" \| "error" \| "loading", title, description?, action?: { label, onClick(id) }, duration? }`. `update(id, patch)` morphs a toast in place and restarts its timer; `dismiss(id?)` closes one or all.

## Notes

- Calling `useToastStack()` outside a `ToastStackProvider` throws. Each provider scopes its own queue.
- Reusing an `id` in `toast()` updates that toast in place instead of stacking a new one.
- The region is `aria-live="polite"`. Timers pause while the stack is hovered, focused, being dragged, or the tab is hidden; the timer bar holds with them and restarts when `update()` restarts the timer. Swipe right to dismiss.
- The timer bar sits on the bottom edge for bottom positions and the top edge for top positions, and is hidden with reduced motion.
- Reduced motion replaces the stacking springs with fades.
- Reads `--surface`, `--hover`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--shadow-raised`, `--shadow-floating`, and the tone tokens `--green`, `--accent`, `--orange`, `--red`.
