# Item

A row in a list of things: media, a title and description, actions, and optional header and footer rows, plain, outlined or muted, with the whole row as a link when given an href.

## When to use

- Lists of records that open or carry an action: cells, tokens, people, files, integrations.
- Settings rows with a description and a control at the end.
- Not for tabular data compared across columns; use `Table`. For a content card with media and a quick look, use `Card`. For a label-value summary line, use `TextRow`.

## Usage

```js
const { Item, ItemGroup, ItemMedia, ItemContent, ItemTitle, ItemDescription, ItemActions, StatusPill } = window.Iris

h(
  ItemGroup,
  { divided: true },
  h(
    Item,
    { as: 'li', href: '/cells/capy-eu-1', size: 'sm' },
    h(ItemMedia, { variant: 'icon' }, databaseIcon),
    h(
      ItemContent,
      null,
      h(ItemTitle, null, h('span', null, 'capy-eu-1')),
      h(ItemDescription, null, 'EU North · 3 nodes'),
    ),
    h(ItemActions, null, h(StatusPill, { tone: 'green' }, 'Healthy')),
  ),
)
```

## Props

**Item**

| Prop      | Type                              | Default   | Description                                                                  |
| --------- | --------------------------------- | --------- | ---------------------------------------------------------------------------- |
| `variant` | `"plain" \| "outline" \| "muted"` | `"plain"` | No ground, a hairline on `surface`, or the `inset` ground.                   |
| `size`    | `"sm" \| "md"`                    | `"md"`    | Padding and gap.                                                             |
| `href`    | `string`                          | –         | Makes the whole row a link named by its `ItemTitle`; actions stay pressable. |
| `as`      | `"div" \| "li" \| "article"`      | `"div"`   | Element rendered; `li` inside an `ItemGroup`.                                |

**ItemMedia** takes `variant` `"plain"`, `"icon"` (a tile on `shadow-btn`) or `"image"`. **ItemContent** holds **ItemTitle** (one line, put the text in a `span` to truncate) and **ItemDescription** (two lines). **ItemActions** sits at the end, **ItemHeader** and **ItemFooter** take full rows. **ItemGroup** is a list; `divided` draws hairlines between rows.

## Notes

- With `href` the row link covers the row and is named by the title through `aria-labelledby`; its keyboard focus outline wraps the whole row. Links and buttons in `ItemActions` and `ItemFooter` sit above it.
- Radii and edges follow the system: `card` radius, `line` hairlines, the icon tile on `shadow-btn` without a border. Only colours transition.
