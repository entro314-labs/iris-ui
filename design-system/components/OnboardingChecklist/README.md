# OnboardingChecklist

A getting-started checklist with a progress ring that opens the next step, runs its action, and folds finished steps away.

## When to use

- A short, one-time setup of three to eight steps for a new account or workspace.
- Steps that can be completed from the list itself (copy a connection string, create a preview) or checked off by hand.
- Steps whose completion your app already knows (a payment method on file, a verified domain): pass `completed` from your data and give each step an `href` to the page where it is done.
- Not for a strict ordered flow with its own screens: use `Stepper` with your form. Not for a single reminder: use `Alert`.

## Usage

```js
const { OnboardingChecklist } = window.Iris

h(OnboardingChecklist, {
  title: 'Get started with CapyDB',
  doneTitle: 'Your project is ready',
  defaultCompleted: ['project'],
  steps: [
    { id: 'project', title: 'Create a project' },
    {
      id: 'preview',
      title: 'Create a preview database',
      description: 'A clone of 256 MB is ready in about 10 s.',
      actionLabel: 'Create preview',
      onAction: () => api.createPreview(),
    },
    { id: 'invite', title: 'Invite your team' },
  ],
  onCompletedChange: (ids) => saveProgress(ids),
})

// Controlled: done steps come from your data, and each step links to where it is done.
h(OnboardingChecklist, {
  title: 'Set up your organization',
  completed: setupDone, // e.g. ['organization'], from the server
  onCompletedChange: (ids) => markDone(ids), // only manual ticks and finished actions ask
  steps: [
    { id: 'billing', title: 'Add a payment method', actionLabel: 'Open billing', href: '/settings/billing' },
    { id: 'sso', title: 'Turn on single sign-on', actionLabel: 'Open security', href: '/settings/security' },
    { id: 'call', title: 'Book an onboarding call', manual: true },
  ],
})
```

## Props

| Prop                | Type                            | Default            | Description                                                                                                                      |
| ------------------- | ------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `title`             | `string`                        | —                  | Required. Heading while steps remain.                                                                                            |
| `doneTitle`         | `string`                        | `"You’re all set"` | Heading once every step is done.                                                                                                 |
| `steps`             | `OnboardingStep[]`              | —                  | Required. `{ id, title, description?, actionLabel?, onAction?, href?, manual? }`. See below.                                     |
| `completed`         | `string[]`                      | —                  | Controlled done ids, for completion that comes from your data. Steps are then not ticked by hand unless they set `manual`.       |
| `defaultCompleted`  | `string[]`                      | `[]`               | Step ids already done (uncontrolled).                                                                                            |
| `onCompletedChange` | `(completed: string[]) => void` | —                  | Uncontrolled: called with the done ids after every change. Controlled: called with the ids a tick or a finished action asks for. |
| `defaultHidden`     | `boolean`                       | `false`            | Start with the list folded under its header.                                                                                     |
| `onHiddenChange`    | `(hidden: boolean) => void`     | —                  | Called when Hide / Show is toggled.                                                                                              |
| `className`         | `string`                        | —                  | Extra class.                                                                                                                     |

`OnboardingStep`:

| Field         | Type                          | Description                                                                                                                                                                                                  |
| ------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`, `title` | `string`                      | Required.                                                                                                                                                                                                    |
| `description` | `string`                      | Shown when the step is open.                                                                                                                                                                                 |
| `actionLabel` | `string`                      | The step's button, or the text of its link with `href`. A step without it has no button.                                                                                                                     |
| `onAction`    | `() => void \| Promise<void>` | Runs the step. Resolve to check it off, or throw an `Error` to keep it open and show its message. Not used when the step has an `href`.                                                                      |
| `href`        | `string`                      | Makes the button a link to where the step is done, rendered with the app's link component (`IrisProvider`), so client-side routers work. Needs `actionLabel` for its text; takes precedence over `onAction`. |
| `manual`      | `boolean`                     | Whether the check ticks the step by hand. Defaults to `true`, or `false` when `completed` is passed.                                                                                                         |

## Notes

- Uncontrolled, state is held after mount; persist it with `onCompletedChange` and feed it back through `defaultCompleted`.
- Controlled with `completed`, the list follows your data: a step that becomes done strikes through and folds away like a ticked one. A tick on a `manual` step and a resolved `onAction` call `onCompletedChange` with the requested ids and change nothing until `completed` does; to keep the button's spinner until your data catches up, await the refresh inside `onAction`.
- A step that cannot be ticked by hand shows its check as a plain indicator (not a control), and its title reads "(done)" or "(to do)" to assistive tech.
- Hand ticks are `aria-checked` toggles; the next open step takes focus after one finishes, and pending actions set `aria-busy`.
- Finished steps strike through and collapse into a "{n} completed" row that can be reopened. Reduced motion removes the folding animation.
- Reads `--accent`, `--on-accent`, `--surface`, `--hover`, `--line`, `--line-strong`, `--ink`, `--ink-2`, `--ink-3`, `--red`, and the `Button` (accent step action).
