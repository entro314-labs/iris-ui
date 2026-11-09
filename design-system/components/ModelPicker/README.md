# ModelPicker

A searchable picker for an AI model that shows each one's context window, price per million tokens in and out, speed and capabilities, with a table that compares them side by side.

## When to use

- Any AI surface where people choose the model behind a draft, a chat or an agent, and the trade-off between price, speed and context matters.
- Settings pages that set a default model per workspace.
- Models that think for a chosen length: give them `efforts` and the panel adds an effort switch under the list.
- Not for a short list of plain choices; use `Select` or `MorphSelect`.

## Usage

```js
const { ModelPicker } = window.Iris

h(ModelPicker, {
  label: 'Model for drafts',
  models: [
    {
      id: 'swift',
      name: 'Swift 2',
      context: 128000,
      inputPrice: 0.15,
      outputPrice: 0.6,
      speed: 'fast',
      tags: ['tools'],
    },
    { id: 'deep', name: 'Deep 2', context: 200000, inputPrice: 5, outputPrice: 20, speed: 'slow', tags: ['reasoning'] },
  ],
  value: model,
  onValueChange: setModel,
})
```

## Props

| Prop                       | Type                      | Default                                           | Description                                                                                                                                                             |
| -------------------------- | ------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `models`                   | `ModelOption[]`           | –                                                 | `{ id, name, context, inputPrice, outputPrice, speed, tags?, description?, disabled?, efforts?, defaultEffort? }`. `efforts` is `{ id, label, hint? }[]`, lowest first. |
| `value` / `defaultValue`   | `string`                  | first                                             | The chosen model's id.                                                                                                                                                  |
| `onValueChange`            | `(id, model) => void`     | –                                                 | Called when a model is chosen.                                                                                                                                          |
| `label`                    | `string`                  | `"Model"`                                         | The field label.                                                                                                                                                        |
| `currency` / `locale`      | `string`                  | `"USD"` / `"en-US"`                               | Formats prices.                                                                                                                                                         |
| `defaultOpen`              | `boolean`                 | `false`                                           | Opens the panel on first render.                                                                                                                                        |
| `effort` / `defaultEffort` | `string`                  | the model's `defaultEffort`, else its first level | The chosen effort level's id, for models with `efforts`.                                                                                                                |
| `onEffortChange`           | `(effort, model) => void` | –                                                 | Called when the effort changes, by hand or when a newly chosen model lacks the old level.                                                                               |

## Notes

- The trigger and panel follow `Select` and the menu panel: the same field, panel radius, entrance and highlight. Context reads as 128k or 1M; prices are per million tokens, input then output, as the panel's footer says.
- Speed is three bars beside its word (fast, balanced, slow), so it never rests on the bars alone. Capabilities are plain chips.
- Keyboard: the panel opens with the cursor in search; ↑ ↓ Home End move the highlight through `aria-activedescendant` and Enter chooses. Search matches the name, the speed and the capabilities.
- Compare swaps the list for a table of every model with the chosen one tinted; a name in the table chooses it, and the back arrow returns to the list. Compare and the back arrow are ghost `Button`s.
- Effort: while the chosen model has `efforts`, the trigger shows rising bars filled to the level beside its word, and the panel shows a `SegmentedControl` of the levels with the level's hint under it. The hint swaps with a short blur crossfade (a plain fade with reduced motion) in a fixed-height line, so the panel never jumps. Choosing a model with levels keeps the panel open so the effort can be set next; Escape or a press outside closes it. Models without levels close the panel on choice, as before.
- Switching models keeps the effort when the new model has the same level; otherwise it takes the level at the same height on the new model's scale and reports it through `onEffortChange`.
- Use your own model names. The demo uses neutral tier names rather than any provider's products.
