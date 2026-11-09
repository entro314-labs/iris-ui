# PillNav

A compact pill-shaped site navigation: a brand bubble and a capsule of links, with a pill that glides between items and stretches as it goes, and a menu button whose panel opens out of it once the links no longer fit.

## When to use

- The whole navigation of a small site, a landing page or a portfolio: a handful of flat destinations, floating over or above the content.
- When the same bar should work on a phone without a second component: it folds into a menu button on its own when its container is too narrow.
- Not for sections that hold several destinations each; use `NavigationMenu`, or `SiteHeader` for a full header with actions. Not for in-page sections; use `LineNav` or `Tabs`.

## Usage

```js
const { PillNav } = window.Iris

h(PillNav, {
  label: 'CapyDB',
  brand: { name: 'CapyDB', href: '/', mark: h(Logo) },
  items: [
    { value: 'product', label: 'Product', href: '/' },
    { value: 'pricing', label: 'Pricing', href: '/pricing' },
    { value: 'docs', label: 'Docs', href: '/docs' },
  ],
  current: section,
  onCurrentChange: setSection,
})
```

## Props

| Prop                                             | Type                    | Default   | Description                                                                                         |
| ------------------------------------------------ | ----------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `items`                                          | `PillNavItem[]`         | –         | `{ value, label, href?, icon? }`. Items with an `href` render as links, the rest as buttons.        |
| `brand`                                          | `{ name, href?, mark }` | –         | A round mark before the bar; `name` is its accessible name.                                         |
| `current` / `defaultCurrent` / `onCurrentChange` | `string`                | –         | The item holding the current page, controlled or initial.                                           |
| `onNavigate`                                     | `(destination) => void` | –         | Called for every item and the brand, with `{ label, href?, section? }`.                             |
| `effect`                                         | `"glide" \| "fill"`     | `"glide"` | A pill that springs between hovered items, or a fill that rises in each item as its label rolls up. |
| `indicator`                                      | `"pill" \| "dot"`       | `"pill"`  | The pill rests on the current item, or a dot springs under it.                                      |
| `tone`                                           | `"ink" \| "accent"`     | `"ink"`   | Colour of the pill, the fill and the current row in the menu.                                       |
| `layout`                                         | `"split" \| "joined"`   | `"split"` | The brand in its own bubble beside the bar, or both in one capsule.                                 |
| `label`                                          | `string`                | `"Main"`  | Accessible name of the navigation landmark and the menu panel.                                      |
| `className`                                      | `string`                | –         | Classes on the root, such as `justify-center`.                                                      |

## Notes

- The nav fills its container's width and sets the bar at the start; pass `className="justify-center"` to center it. It folds when the expanded bar is wider than that box, measured continuously, so give it the space the links may use (in a flex header, `flex-1 min-w-0`).
- Glide: the pill's leading edge is stiffer than its trailing edge, so it stretches toward the item and thins a little until the tail catches up; the labels under it turn to the pill's text colour as it passes. Fill: a circle rises from below the item while the label rolls up and an inverted copy rolls in.
- The menu is a Base UI popover anchored under the bar: it opens out of the button as a circle growing to the panel, its rows drop in one after another, and the button's two lines turn into a cross. Escape and an outside press close it; choosing a row closes it too.
- Keyboard: Tab moves through the items and the glide pill follows keyboard focus. In the folded state, Enter or Space on the menu button opens the panel and focuses its first row (a pointer open focuses the panel itself, without a ring); Tab moves through the rows, and focus returns to the button on close.
- Reduced motion: the pill and dot jump to their place and fade, the fill and roll switch at once, and the menu only fades.
- Reads `ink`, `ink-2`, `page`, `accent`, `on-accent`, `surface`, `line`, `hover`, `shadow-floating`, `radius-button`, `radius-panel` and the `fast`, `standard` and `considered` durations. The bar is a translucent glass of `surface` over what scrolls under it.
