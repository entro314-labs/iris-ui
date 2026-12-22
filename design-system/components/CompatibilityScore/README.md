# CompatibilityScore

A match score between two people: a ring with the overall percentage and its band in words, the weighted factors behind it as bars, and an explain panel.

## When to use

- A flatmate, tenant or room match where people need to see why the number is what it is.
- Beside two profiles, to show what they have in common (pass `profiles`).
- Not for a single measured value against a range; use `Gauge`. Not for a level on a short named scale; use `LevelBars`.

## Usage

```js
const { CompatibilityScore } = window.Iris

h(CompatibilityScore, {
  label: 'Match for Bright double room in Pangrati',
  factors: [
    { id: 'lifestyle', label: 'Lifestyle', weight: 25, score: 88, detail: 'Both early risers' },
    { id: 'personality', label: 'Personality', weight: 25, score: 76, detail: 'INFJ and ENFP' },
    { id: 'budget', label: 'Budget', weight: 20, score: 90 },
    { id: 'location', label: 'Location', weight: 15, score: 80 },
    { id: 'preferences', label: 'Preferences', weight: 15, score: 87 },
  ],
  profiles: [
    { name: 'Dafni Rokka', detail: 'Student, Patras', traits: ['INFJ', 'Early riser', 'Non-smoker'] },
    { name: 'Ana Ferreira', detail: 'Relocating engineer, Lisbon', traits: ['ENFP', 'Early riser', 'Non-smoker'] },
  ],
})
```

## Props

| Prop           | Type                                                                | Default                                | Description                                                                                                                     |
| -------------- | ------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `factors`      | `{ id, label, weight, score, detail? }[]`                           | MyRoomie's five factors                | `weight` is the factor's share (normalised, so it need not add up to 100); `score` is 0–100. The score is the weighted average. |
| `bands`        | `{ from, label, tone: "green" \| "accent" \| "orange" \| "red" }[]` | Low from 0, Good from 60, High from 80 | The highest band the score reaches names it under the number and colours the ring.                                              |
| `profiles`     | `[{ name, detail?, traits }, { name, detail?, traits }]`            | —                                      | Two people side by side with initials avatars. Traits both share (case-insensitive) are ticked.                                 |
| `label`        | `string`                                                            | `"Compatibility score"`                | The heading and the accessible name of the score.                                                                               |
| `explainLabel` | `string`                                                            | `"Explain"`                            | The label on the button that opens the weighting.                                                                               |
| `surface`      | `'plain' \| 'flood'`                                                | `'plain'`                              | `flood` turns the card to the ramp's colour at the score, with the ring and bars in white.                                      |
| `className`    | `string`                                                            | —                                      | Extra classes on the card.                                                                                                      |

## Notes

- Accessibility: the ring is a `role="meter"` whose `aria-valuetext` names the band ("84 %, High"); each factor bar is a meter read as "88 of 100, counts for 25 %". The band is written out, and shared traits carry a tick and a hidden ", shared", so nothing rests on colour. The explain panel is an Iris `Popover`, opened and closed from the keyboard.
- Motion: the ring closes and the bars fill one after another the first time the card scrolls into view. With reduced motion they are full from the start. Server rendered marks fill on their own after 2.4s if scripts are late. The number itself does not count up, so it is right before scripts run.
- The layout reflows on its own width: below 420px the ring sits above the factors, below 480px the profiles stack.
- Style: Tiles (see `@/lib/tiles`): the ring is one thick solid arc in its band's colour whose rounded ends sit on the value. The factor bars take the ramp's colour at their score, from the weakest factor to the strongest.
- `surface: 'flood'` draws the ring and the bars in white whatever the band, whose name under the number says which it is.
- Reads `--green`, `--accent`, `--orange`, `--red`, `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--accent-tint`, `--inset`, `--line`, `--surface` and `--line-soft`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
