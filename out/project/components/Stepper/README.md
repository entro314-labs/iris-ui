# Stepper

A steps indicator that shows where someone is in a multi-step flow, what is done, and where something failed.

## When to use
- Onboarding, checkout, setup, and deploy flows with a fixed order of steps.
- Above (horizontal) or beside (vertical) the step content, driven by your own `current` index.
- Not for an unordered setup list: use `OnboardingChecklist`. Not for switching between peer views: use `Tabs`. For page hierarchy use `Breadcrumb`.

## Usage
```js
const { Stepper } = window.Arcade;

h(Stepper, {
  label: 'Workspace setup',
  current: step,
  onStepSelect: setStep,
  steps: [
    { id: 'account', label: 'Account', description: 'Name and region' },
    { id: 'source', label: 'Data source', description: 'Connect a drive' },
    { id: 'launch', label: 'Launch', error: step === 2 && failed ? 'Checks failed' : undefined }
  ]
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `steps` | `{ id: string; label: string; description?: string; error?: string }[]` | — | Required. `error` marks a step as failed and replaces its description. |
| `current` | `number` | — | Required. Index of the step in progress; `steps.length` marks the flow complete. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Layout. |
| `onStepSelect` | `(index: number) => void` | — | Makes completed steps selectable by click or keyboard. Without it the stepper is read only. |
| `details` | `"all" \| "current"` | `"all"` | `current` shows only the active step's description (errors always show). |
| `compact` | `boolean` | `false` | Markers only, with the current label underneath. Horizontal steppers switch to this below 30rem on their own. |
| `label` | `string` | `"Progress"` | Accessible name. |
| `completeLabel` | `string` | `"All steps complete"` | Announced, and shown in the compact caption, when every step is done. |
| `className` | `string` | — | Extra class. |

## Notes
- The current step has `aria-current="step"` and changes are announced through a polite live region. With `onStepSelect`, arrow keys move between completed steps (RTL aware).
- Markers morph between number, check, and alert, and connectors fill on a spring; reduced motion updates instantly.
- Reads `--accent`, `--danger`, `--surface`, `--foreground`, `--text-muted`, `--radius-pill`.

Source: arc-library `registry/components/stepper`
