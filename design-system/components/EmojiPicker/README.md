# Emoji picker

A panel for choosing an emoji: search over names and words, categories that scroll the grid and follow it, recent emoji first, and arrow keys across the grid; the emoji set ships with it.

## When to use

- Reactions, status emoji and message composers, where any emoji may be wanted.
- Inside a `Popover` opened from a smiley button.
- Not for a fixed handful of reactions; `Reactions` offers its own short set. Not for icons in the interface; use the icon set.

## Usage

```js
const { EmojiPicker, Popover } = window.Iris

h(EmojiPicker, {
  recent: ['👍', '🎉', '✅'],
  autoFocus: true,
  onSelect: (emoji) => addReaction(emoji.emoji),
})
```

## Props

| Prop        | Type                     | Default | Description                                   |
| ----------- | ------------------------ | ------- | --------------------------------------------- |
| `onSelect`  | `(emoji: Emoji) => void` | –       | Called with `{ emoji, name, keywords }`.      |
| `recent`    | `string[]`               | `[]`    | Emoji characters listed first under "Recent". |
| `columns`   | `number`                 | `8`     | Cells per row; the panel width follows.       |
| `autoFocus` | `boolean`                | `false` | Puts the cursor in the search field on mount. |
| `className` | `string`                 | –       | Extra classes on the panel.                   |

## Notes

- The set is about 550 everyday emoji in eight categories, each with a name and search words, all from Unicode 13 or earlier so current systems draw them. It is bundled with the component: no network, no image CDN. Emoji are drawn by the system font, so they look native on each platform.
- Search matches every typed word against the name or the start of a search word; Enter in the field picks the first result and ↓ moves into the grid.
- The grid is one tab stop: arrows move by cell and by row, Home and End jump to the ends, ↑ from the top row returns to the search. Each cell is named for screen readers; the line under the grid names the emoji under the pointer or focus.
- The category row uses the pressed tint for the section in view and scrolls smoothly to a section; under reduced motion it jumps.
- The panel is the menu panel: `panel` radius, hairline, `shadow-floating`. Keeping `recent` is up to you, in state or storage.
- No skin-tone variants: emoji show in their default tone.
