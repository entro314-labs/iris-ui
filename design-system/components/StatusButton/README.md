# StatusButton

A `Button` that shows its own progress: a spinner while the work runs, then a check with an optional label, then back to rest.

## When to use

- Sends, saves and submissions in any `Button` variant or size, where the result shows on the button itself.
- Form submissions whose status lives elsewhere (`useActionState`, a mutation hook): pass `status` and leave out `onClick`.
- For the compact ink action with an arrow and text labels for each phase, use `ActionButton`. For copying a value, use `CopyButton`. For results that need more than a word, use `Toast`.

## Usage

```js
const { StatusButton } = window.Iris;

// Uncontrolled: the button follows the promise.
h(StatusButton, { successLabel: "Invite sent", onClick: () => api.invite("maya@anasa.app") }, "Invite Maya");

// Controlled: the form owns the status.
const [state, action, pending] = React.useActionState(publish, null);
h(StatusButton, { type: "submit", status: pending ? "loading" : state?.ok ? "success" : "idle" }, "Publish");
```

## Props

| Prop              | Type                               | Default | Description                                                                                  |
| ----------------- | ---------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| `children`        | `ReactNode`                        | —       | Required. The resting content.                                                               |
| `onClick`         | `(event) => void \| Promise<void>` | —       | Uncontrolled mode: loading while the returned promise is pending, then success.              |
| `status`          | `"idle" \| "loading" \| "success"` | —       | Controlled mode.                                                                             |
| `onStatusChange`  | `(status) => void`                 | —       | Called on every change, including the return to idle after `successDuration`.                |
| `successLabel`    | `ReactNode`                        | —       | Shown beside the check. Without it the check stands alone and is announced as "Done".        |
| `successDuration` | `number`                           | `1500`  | Milliseconds the success state shows before the button returns to idle.                      |
| `onActionError`   | `(error: unknown) => void`         | —       | Called when `onClick` rejects; the button returns to idle. Without it the error is rethrown. |
| `...props`        | `ButtonProps`                      | —       | `variant`, `size` and native attributes pass to `Button`; `loading` is set from the status.  |

## Notes

- Built on `Button`: its spinner shows while loading and its label swap brings in the check. While busy the button holds the width it had when pressed, so a shorter spinner or check never moves what sits beside it; a longer success label still widens it.
- Loading and success keep the button focusable (`aria-disabled`, `aria-busy` while loading) and ignore presses; `data-status` is exposed for styling.
- A visually hidden live region announces "Working", then the success label or "Done".
- Reduced motion turns the swaps into fades and holds the spinner still, as `Button` does.
