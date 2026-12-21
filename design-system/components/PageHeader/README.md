# PageHeader

A project page header with breadcrumb, status, team and actions that folds into a compact bar as the page scrolls, over tabs whose counts roll when they change.

## When to use

- The top of a detail page in an app (a project, customer or document) with a few sections as tabs.
- When the page is long and the title should stay reachable without taking the whole screen.
- Not for a marketing site navigation bar: use `SiteHeader`.
- Not for tabs on their own: use `Tabs`.

## Usage

```js
const { PageHeader, Badge, Button } = window.Iris

// The demo, as on this card.
h(PageHeader)

// Your own page. The frame needs a height: the header holds still and the body scrolls inside it.
h(
  PageHeader,
  {
    className: 'h-dvh',
    title: 'api',
    status: h(Badge, { tone: 'success' }, 'Ready'),
    breadcrumbs: [{ label: 'Projects', href: '/projects' }, { label: 'api' }],
    lead: 'A production database in its own cell, serving the shop’s API.',
    actions: [{ key: 'pause', label: 'Pause', onSelect: pause }],
    menu: [{ key: 'copy', label: 'Copy link', onSelect: copyLink }],
    primary: h(Button, { size: 'sm' }, 'Create preview'),
    tabs: [
      { value: 'overview', label: 'Overview' },
      { value: 'backups', label: 'Backups', count: 2 },
    ],
    value: tab,
    onValueChange: setTab,
  },
  (open) => (open === 'backups' ? h(Backups) : h(Overview)),
)
```

## Props

Without `title` the block renders its demo: an mpath project (North ridge team / Projects / Public launch) with Follow, Share update, a menu and New task, and four tabs.

| Prop                                     | Type                                                                            | What it does                                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `title`                                  | `string`                                                                        | The page's name. It moves into the bar when the header folds.                                                                         |
| `status`, `compactStatus`                | `ReactNode`                                                                     | The state beside the title, and a smaller one for the folded bar (the same by default).                                               |
| `breadcrumbs`                            | `{ label, href?, onSelect? }[]`                                                 | The way here. The last step is the page itself. On a narrow frame only the last two show.                                             |
| `lead`, `meta`                           | `ReactNode`                                                                     | A sentence or two under the title, and a quiet row under that. A string lead is set as a paragraph; anything else is placed as given. |
| `actions`                                | `{ key, label, icon?, onSelect, disabled?, loading?, menuLabel?, menuIcon? }[]` | Secondary buttons. They fold into the menu when the bar gets narrow.                                                                  |
| `menu`                                   | same shape                                                                      | Entries that always sit in the overflow menu.                                                                                         |
| `primary`                                | `ReactNode`                                                                     | The one action that never folds.                                                                                                      |
| `tabs`                                   | `{ value, label, count? }[]`                                                    | The sections. A count rolls when it changes. With no tabs the body is plain content.                                                  |
| `value`, `defaultValue`, `onValueChange` |                                                                                 | The open tab, controlled or not.                                                                                                      |
| `children`                               | `ReactNode \| (tab) => ReactNode`                                               | The body. It scrolls; the header does not.                                                                                            |
| `headingLevel`                           | `1 \| 2`                                                                        | 2 by default, for a block inside a page; 1 when it is the page.                                                                       |
| `labels`                                 |                                                                                 | The header's own words, for another language.                                                                                         |
| `tooltip`                                | `boolean`                                                                       | Shows the overflow button's name (`labels.more`, "More actions") in a tooltip on hover and keyboard focus.                            |
| `className`, `bodyClassName`             | `string`                                                                        | Size the frame (it needs a height) and pad the body. `--page-header-pad` and `--page-header-pad-narrow` set the gutter.               |

## Notes

- The frame scrolls internally; past 16 px the intro collapses and the bar condenses. Selecting a tab keeps the header condensed if it already was. The body is always kept a little taller than the room it has once the header is folded, so a short page can still fold it and never flickers between the two states.
- Breadcrumb steps with an `href` render through `IrisProvider`'s link.
- Tabs are Base UI Tabs (arrow keys move between tabs and select as they go). The overflow menu has a highlight that glides between items.
- Sample people have no portraits, so avatars show initials. Breakpoints follow the frame's own width (container queries at 720, 560 and 460 px): secondary actions fold into the overflow menu and secondary columns drop.
- Reduced motion turns the folding, rolling counts and row transitions into instant changes.
