# AvatarPicker

An avatar chooser built around a coin: the chosen avatar sits on a coin that turns edge-on to swap faces when dragged, flicked, tapped or shuffled, over a radio group of the options.

## When to use

- A profile or onboarding step where someone picks their picture from a set you provide: illustrations, uploaded photos, or their initials.
- When choosing is a small moment worth some play; the options stay a plain radio group for the keyboard.
- Use **RadioCards** for choices that need a description or price, **Avatar** to show someone's picture once chosen, and **FileUpload** to take a new photo.

## Usage

```js
const { AvatarPicker } = window.Iris

h(AvatarPicker, {
  options: [
    { value: 'hills', label: 'Hills', src: '/avatars/hills.svg' },
    { value: 'waves', label: 'Waves', src: '/avatars/waves.svg' },
    { value: 'initials', label: 'Initials' },
  ],
  displayName: 'Dafni Rokka',
  value: avatar,
  onValueChange: setAvatar,
  name: 'avatar',
  label: 'Profile picture',
})
```

## Props

| Prop                                       | Type                                | Default          | Description                                                                                                          |
| ------------------------------------------ | ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| `options`                                  | `AvatarPickerOption[]`              | — (required)     | `{ value, label, src? }` in order; turning the coin steps through them. Without `src`, an option shows the initials. |
| `displayName`                              | `string`                            | — (required)     | The person's name: initials for options without a picture, and the caption under the coin.                           |
| `value` / `defaultValue` / `onValueChange` | `string` / `string` / `(v) => void` | — / first option | The chosen option, controlled or uncontrolled. Called when an option is picked or the coin lands.                    |
| `name`                                     | `string`                            | —                | Form field name. Renders a hidden input with the chosen value.                                                       |
| `label`                                    | `string`                            | `"Avatar"`       | Names the radio group for assistive technology.                                                                      |
| `className`                                | `string`                            | —                | Extra class on the root.                                                                                             |

## Notes

- The options are a `radiogroup` with one tab stop: arrow keys move and choose, Home and End jump to the ends, and a click picks. Each option is named by its `label`; the pictures inside are decorative.
- The coin repeats the chosen option for the eye and is hidden from assistive technology. Drag or flick it sideways to step through the options (it coasts on the release speed, ten faces at most), tap it for the next, or press the shuffle button for a random other one. A landing is announced politely.
- A picked option flips the coin once toward it, and one ring glides from option to option on the `morph` spring. The bezel and the dice turn with the coin.
- Reduced motion: the coin never turns. A pick swaps the face at once, a tap or drag steps one option in its direction, shuffle jumps to a random one, and the ring moves without gliding.
- Reads `ink`, `ink-2`, `line`, `line-strong` (bezel and coin edge), `control-on` (selection ring), `hover` and `scrim` (the shade as the coin turns edge-on). Uses `Avatar` and `Button`.
