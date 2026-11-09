# BranchedMenu

Section navigation whose groups unfold with drawn branch lines: each link hangs off a trunk by a curved hairline, and the branch to the current page is drawn in accent.

## When to use

- The sidebar of a docs site, a help centre or a settings area: a handful of groups, each with a few pages.
- When the reader should see where the current page sits in its group at a glance.
- Not for a file tree or other deep, selectable hierarchy; use `TreeView`. Not for an app's main rail; use `SidebarNav`. Not for one flat list of links; use `LineNav`.

## Usage

```js
const { BranchedMenu } = window.Iris

h(BranchedMenu, {
  label: 'notdocs docs',
  activeHref: '/docs/editing-together',
  sections: [
    { label: 'Overview', href: '/docs' },
    {
      label: 'Workspace',
      items: [
        { label: 'Documents', href: '/docs/documents', icon: h(FileText, { size: 16 }) },
        { label: 'Comments', href: '/docs/comments', icon: h(MessageSquare, { size: 16 }) },
        { label: 'Editing together', href: '/docs/editing-together', icon: h(Users, { size: 16 }) },
      ],
    },
  ],
})
```

## Props

| Prop          | Type                                                                | Default                        | Description                                                                                                           |
| ------------- | ------------------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `sections`    | `({ label, items: { label, href, icon? }[] } \| { label, href })[]` | required                       | Groups that unfold to their links, or top-level links. `icon` is a 16px node before the label.                        |
| `activeHref`  | `string`                                                            | —                              | The `href` of the current page. Its link gets `aria-current="page"` and the accent branch.                            |
| `defaultOpen` | `string[]`                                                          | the group holding `activeHref` | Labels of the groups open at first. Groups then open and close on their own; several can be open at once.             |
| `onItemClick` | `(item: { label, href, icon? }, event) => void`                     | —                              | Called on a link click, before the browser or router follows it. Call `event.preventDefault()` to handle it yourself. |
| `label`       | `string`                                                            | `"Sections"`                   | The navigation's accessible name.                                                                                     |
| `className`   | `string`                                                            | —                              | Extra classes on the `nav`. It is 240px wide by default (`w-60`), capped at its container.                            |

## Notes

- Markup is a disclosure navigation: a `nav` with a list; each group is a `button` with `aria-expanded` and `aria-controls` followed by its list of links, and the current link has `aria-current="page"`. Tab moves through the group buttons and the links of open groups; Enter or Space opens and closes a group. A closed group's links are removed, so they leave the tab order.
- Links render through the `IrisProvider` link component (a plain `<a>` by default, `next/link` if you pass it).
- A 2px bar on the rail marks the open group that holds the current page and glides to the next group when the current page changes. A closed group hides it.
- Motion: groups unfold on the smooth spring, their lines fade in just after, and the accent branch draws from the top of the trunk to the current link in 480ms. With reduced motion everything changes at once.
- Rows are a fixed 36px, which the branch geometry relies on; keep link labels to one line (they don't wrap).
- Reads `--line-strong`, `--accent`, `--accent-ink`, `--ink`, `--ink-2`, `--radius-control` and `--radius-mark`.
