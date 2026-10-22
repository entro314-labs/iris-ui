# SiteHeader

A website header in three layouts (simple, centered capsule, mega menu) that sticks to the top, turns solid once the page scrolls, glides an indicator to the current section and folds into a menu sheet on narrow containers.

## When to use
- The top navigation of a marketing site, docs site or landing page.
- `mega` when sections have several destinations worth describing; `simple` or `centered` for five or fewer flat links.
- Not for the header of an app page with tabs and actions: use `PageHeader`.
- Not for in-page section tabs: use `Tabs` or `ArcSegmentedControl`.

## Usage
```js
const { SiteHeader } = window.Arcade;

h(SiteHeader, {
  variant: 'mega',
  brand: { name: 'Arcade', href: '/', mark: h(MyLogo) }, // omit mark for a plain-type wordmark
  items: [
    { value: 'product', label: 'Product', links: [
      { label: 'Assistants', description: 'Agents that work inside your tools', href: '/assistants' },
      { label: 'Knowledge', description: 'Search across docs, tickets and chat', href: '/knowledge' },
    ], feature: { title: "What's new in 3.8", description: 'Shared prompt libraries.', href: '/changelog' } },
    { value: 'pricing', label: 'Pricing', href: '/pricing' },
  ],
  defaultCurrent: 'product',
  secondaryAction: { label: 'Sign in', href: '/login' },
  primaryAction: { label: 'Start free', href: '/signup' },
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"simple" \| "centered" \| "mega"` | `"mega"` | `simple` puts links beside the brand, `centered` centers them in a capsule, `mega` opens panels for items with `links`. |
| `brand` | `{ name, href?, mark? }` | `{ name: "Arcade" }` | Brand link. Without `mark` the name is set in plain type; pass `mark` (a ReactNode) to put a logo before it. |
| `items` | `SiteHeaderItem[]` | sample items | `{ value, label, href?, links?, feature? }`. `links` are `{ label, description?, icon?, href? }`; `feature` is a card `{ title, description?, href?, image? }`. |
| `current` / `defaultCurrent` | `string` | none | Value of the item that holds the current page (controlled / uncontrolled). |
| `onCurrentChange` | `(value) => void` | none | Called when a destination inside an item is chosen. |
| `onNavigate` | `(destination) => void` | none | Called for every destination: items, panel links, the brand and actions with an href. |
| `secondaryAction` | `{ label, href?, onClick? } \| null` | `{ label: "Sign in" }` | Quiet action before the primary one. `null` hides it. |
| `primaryAction` | `{ label, href?, onClick? } \| null` | `{ label: "Get Arcade" }` | The one primary action. `null` hides it. |
| `sticky` | `boolean` | `true` | Sticks to the top of its scroll container. |
| `scrollContainer` | `RefObject<HTMLElement>` | window | The element that scrolls, when it is not the window. |
| `scrollThreshold` | `number` | `8` | Pixels of scroll before the background turns solid. |
| `label` | `string` | none | Accessible name of the navigation landmark. |

## Notes
- The defaults are an "Arcade" plain-type wordmark and a "Get Arcade" action; pass your own `brand` and `primaryAction` for other products. The default `items` include a feature card whose image points at `/media/photos/curved-facade.jpg`, which is not shipped with Arcade, so pass your own `items` (the preview's feature card has no image).
- Destinations render as links when they have an `href` and as buttons otherwise.
- Mega panels open on hover (with a short intent delay) or click, slide in from the side you moved toward, and close on Escape or an outside press. Triggers carry `aria-expanded`.
- Below 760 px of container width the links fold into a menu button that opens a sheet; groups expand inline.
- The preview opens the Product panel once on load so the mega menu is visible.
- Reduced motion swaps the slides and springs for fades.

Source: arc-library `registry/blocks/site-header`
