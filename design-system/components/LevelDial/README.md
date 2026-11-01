# LevelDial

A semicircle dial for picking a level on a short, named scale, with a row of level buttons under the arc and optional content that follows the choice.

## When to use

- Setting a level from a handful of named steps, where the choice changes what the page shows: how much of a plan to show, how much a reply says.
- When the picking itself should feel deliberate, as the first control on a screen or in an onboarding step.
- Not for displaying a measured value; use `Gauge`. For a compact reading of a level beside a label, use `LevelBars`. For switching between views, use `SegmentedControl`; for a plain list of options, use `RadioGroup`.

## Usage

```js
const { LevelDial } = window.Iris;

h(LevelDial, {
  label: "Your level today",
  defaultValue: "low",
  levels: [
    { value: "rest", label: "Rest", description: "One of 8 steps. The rest wait for a fuller day." },
    { value: "low", label: "Low", description: "3 of 8 steps. The rest wait for a fuller day." },
    { value: "steady", label: "Steady", description: "4 of 8 steps. The rest wait for a fuller day." },
    { value: "active", label: "Active", description: "6 of 8 steps. The rest wait for a fuller day." },
    { value: "peak", label: "Peak", description: "All 8 steps, about 22 min." },
  ],
  onValueChange: (level) => console.log(level),
});
```

## Props

| Prop            | Type                                                          | Default     | Description                                                                   |
| --------------- | ------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------- |
| `levels`        | `{ value: string; label: string; description?: ReactNode }[]` | required    | The levels from lowest to highest; the first sits at the left end of the arc. |
| `label`         | `string`                                                      | required    | What is being chosen; the group's visible label.                              |
| `value`         | `string`                                                      | —           | The chosen level, when controlled.                                            |
| `defaultValue`  | `string`                                                      | first level | The level chosen at first, when uncontrolled.                                 |
| `onValueChange` | `(value: string) => void`                                     | —           | Called with the new level's `value`.                                          |
| `name`          | `string`                                                      | generated   | Form name of the radios, for a level submitted with a form.                   |
| `className`     | `string`                                                      | —           | Extra classes on the root. The dial is at most 320px wide.                    |

## Notes

- Accessibility: the level buttons are native radios in a `fieldset` whose legend is `label`, so Tab reaches the group and the arrow keys move the choice. The dial picture is hidden from assistive technology. The chosen level is marked by the needle, a filled button and a heavier label, not by colour alone. A level's `description` follows the group in reading order and is not announced on change.
- Motion: the arc draws itself once on load, the needle sweeps from the first level to the chosen one on mount and springs to each new choice with a small overshoot, and the description crossfades. With reduced motion everything is in place at once. A server rendered needle turns to the chosen level on its own after 2.4s if scripts are late.
- Reads `--accent`, `--accent-tint`, `--accent-ink`, `--ink`, `--ink-3`, `--line-strong`, `--line-soft` and `--hover`.
- Content of different lengths changes the height below the dial; give the parent room for the longest one.
