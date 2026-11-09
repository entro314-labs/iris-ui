# SpotlightTour

An onboarding tour that dims the page, lights each target with a cutout that glides between them, and explains it in a card with Back, Next and Skip.

## When to use

- A first visit to a workspace, or a new feature worth pointing at, in three to five steps.
- Not for help that should stay on screen; use `Popover` or inline text. Not for a checklist of tasks; use `OnboardingChecklist`.

## Usage

```js
const { SpotlightTour } = window.Iris

h(SpotlightTour, {
  open,
  onOpenChange: setOpen,
  steps: [
    { target: '[data-tour="search"]', title: 'Search everything', body: 'Pages, tasks and decisions are all files.' },
    { target: '[data-tour="new"]', title: 'Add a page', body: 'A new page is a new file.' },
  ],
  onFinish: () => markSeen(),
})
```

## Props

| Prop                                    | Type         | Default | Description                                            |
| --------------------------------------- | ------------ | ------- | ------------------------------------------------------ |
| `steps`                                 | `TourStep[]` | –       | `{ target, title, body }`; `target` is a CSS selector. |
| `open` / `defaultOpen` / `onOpenChange` | `boolean`    | –       | The tour's open state.                                 |
| `defaultStep`                           | `number`     | `0`     | The step shown when it opens.                          |
| `onFinish`                              | `() => void` | –       | Called on Done, as distinct from skipping.             |
| `padding`                               | `number`     | `6`     | Space around the lit element, in px.                   |

## Notes

- Built on the Base UI dialog: focus stays in the card, Escape or × skips, and the card is named by the step's title. ← and → step through the tour.
- The dim is an SVG mask with a rounded hole and an accent outline; both glide to the next target on the `smooth` spring, or jump under reduced motion. The card sits under the target when there is room, above it otherwise.
- A step whose target is not on the page shows its card centred.
