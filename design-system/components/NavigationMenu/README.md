# NavigationMenu

A row of top level destinations whose items open panels of links: a current indicator that glides between items, a hover pill, and a panel that springs open and slides its content in from the side you moved toward.

## When to use

- The main navigation of a site or a product's marketing pages, with a few sections that each hold several destinations.
- Inside your own header, when `SiteHeader` (which is built on it) does not fit the layout.
- Not for app commands; use `Menubar`. Not for in-page sections; use `LineNav` or `Tabs`. Below about 760px, offer a menu sheet instead, as `SiteHeader` does.

## Usage

```js
const { NavigationMenu } = window.Iris

h(
  'div',
  { style: { position: 'relative' } },
  h(NavigationMenu, {
    label: 'notdocs',
    items: [
      {
        value: 'product',
        label: 'Product',
        links: [{ label: 'Pages', description: 'Markdown files', href: '/pages' }],
      },
      { value: 'pricing', label: 'Pricing', href: '/pricing' },
    ],
    current: section,
    onCurrentChange: setSection,
  }),
)
```

## Props

| Prop                                             | Type                      | Default       | Description                                                                                     |
| ------------------------------------------------ | ------------------------- | ------------- | ----------------------------------------------------------------------------------------------- |
| `items`                                          | `NavigationMenuItem[]`    | –             | `{ value, label, href?, links?, feature? }`; links are `{ label, description?, icon?, href? }`. |
| `current` / `defaultCurrent` / `onCurrentChange` | `string`                  | –             | The item holding the current page, controlled or initial.                                       |
| `onNavigate`                                     | `(destination) => void`   | –             | Called for every item and panel link, with `{ label, href?, section? }`.                        |
| `panels`                                         | `boolean`                 | `true`        | Items with links open panels; off, every item is a plain link.                                  |
| `appearance`                                     | `"line" \| "capsule"`     | `"line"`      | An underline and a hover pill, or the items in a quiet tray.                                    |
| `onOpenChange`                                   | `(open: boolean) => void` | –             | Called when a panel opens or closes, so a header can turn solid.                                |
| `label`                                          | `string`                  | `"Main"`      | Accessible name of the navigation landmark.                                                     |
| `className`                                      | `string`                  | –             | Classes on the root.                                                                            |
| `panelClassName`                                 | `string`                  | `"inset-x-0"` | Classes on the panel, such as its horizontal inset.                                             |

## Notes

- The panel sits under the bar against the nearest positioned ancestor and spans it, so place the menu in a positioned header or wrapper. `SiteHeader` insets it to its content width.
- Pointer: hover opens after a 70ms intent delay, moving between items swaps the panel at once, and leaving closes it after 180ms, so the pointer can cross the gap into the panel.
- Keyboard: ← → move between items (and switch the open panel), ↓ opens a panel and enters it, ↑ ↓ Home End move inside, ↑ from the first link closes it; Escape closes and returns focus to the item. An outside press closes it.
- Panels grow on a spring and shrink without overshoot; content slides 36px from the side of the newly opened item. Under reduced motion the panel and its content only fade.
- Items with an `href` render as links, the rest as buttons, so demos and real sites share one path.
