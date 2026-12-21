# Card

A bordered surface that groups a title, description, optional media and a footer byline/action, and can open into a larger "quick look".

## When to use

- Browsable collections: listings, documents, notes, projects.
- When each item has a little more than one line of content plus an owner or action.
- Pass `details` when people need more context without leaving the grid; the card grows into a dialog and morphs back.
- Pass `href` when the card stands for a page: the whole card becomes a link, through your router's link set on `IrisProvider`.
- For a list of results where each row is a link (a title, a host or path, a description, pills, meta), use `Item` with `href` in an `ItemGroup`: it is a row, with a header and footer for the host and the meta. `Card` with `href` is a card in a grid: media on top, a title and a byline.
- Use **MetricCard** for a single number, a table (**SortableDataTable**) when items must be compared side by side, and **Dialog** for unrelated modal content.

## Usage

```js
const { Card, Avatar, Button } = window.Iris

h(Card, {
  title: 'Bright double room in Pangrati',
  description: 'A 14 m² room in Athens at €420/month. Viewing on Thursday at 18:30.',
  media: h('img', { src: floorPlan, alt: 'Floor plan of the flat' }),
  avatar: h(Avatar, { name: 'Thanos Galanis', size: 'sm' }),
  meta: 'Thanos Galanis',
  status: 'Updated today',
  action: h(Button, { size: 'sm', variant: 'secondary' }, 'View'),
  details: h(ListingFacts), // optional quick look
})

// The whole card links to the note; the action stays its own button.
h(Card, {
  title: 'Morning pages',
  description: '214 words in Daily / 2026. Saved at 09:24.',
  href: '/daily/2026/morning-pages',
  action: h(Button, { size: 'sm', variant: 'ghost', onClick: pin }, 'Pin'),
})
```

## Props

| Prop                                    | Type                                     | Default      | Description                                                                                                                      |
| --------------------------------------- | ---------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `title`                                 | `string`                                 | — (required) | Heading. With `details` it becomes the button that opens the quick look.                                                         |
| `description`                           | `string`                                 | —            | Supporting copy under the title.                                                                                                 |
| `media`                                 | `ReactNode`                              | —            | Visual at the top (image, illustration). Zooms slightly while hovered.                                                           |
| `avatar`                                | `ReactNode`                              | —            | Small leading visual in the footer, usually an `Avatar`.                                                                         |
| `meta`                                  | `ReactNode`                              | —            | Who the card belongs to, e.g. the owner's name.                                                                                  |
| `status`                                | `string`                                 | —            | Short line under `meta`. Changed words rise in and are announced politely.                                                       |
| `action`                                | `ReactNode`                              | —            | Trailing footer control.                                                                                                         |
| `details`                               | `ReactNode`                              | —            | Quick-look content. When set, the card opens into a larger view; Escape or the close button morphs it back.                      |
| `open` / `defaultOpen` / `onOpenChange` | `boolean` / `boolean` / `(open) => void` | — / `false`  | Controlled or uncontrolled quick-look state.                                                                                     |
| `href`                                  | `string`                                 | —            | Makes the whole card a link named by its title, rendered with the app's link component (`IrisProvider`). Ignored with `details`. |
| `target` / `rel`                        | `string` / `string`                      | —            | Anchor attributes for `href`; `rel` defaults to `noreferrer` with `target="_blank"`.                                             |
| `children`                              | `ReactNode`                              | —            | Extra content rendered after the description.                                                                                    |

## Notes

- With `href`, the title is the link and stretches over the card, so a press anywhere opens it and screen readers hear one link named by the title. Keyboard focus outlines the whole card. `action` sits above the link and keeps its own press, as do links, buttons and fields in `children`; everything else on the card, badges and pills included, hands the press to the link. A card either opens a quick look or links: with both, `details` wins.
- The quick look is a Base UI Dialog (focus trapped, Escape closes, title and description wired up) and portals to `body`.
- The surface, media, title and byline travel on one spring; under reduced motion the dialog simply fades.
- Long `status` text truncates on a single line; keep it short ("Updated today").
- Uses the theme's `surface`, `line`, `line-strong`, `shadow-raised`, `shadow-floating`, `rounded-panel` and `rounded-surface`.
