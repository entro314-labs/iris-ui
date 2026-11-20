# LineNav

A vertical list of links drawn as a ruler, with a hairline tick per item that stretches out for the current and hovered one.

## When to use

- A quiet page index beside a long article, a portfolio or a settings page.
- When the list is short (up to about ten items) and should read as part of the layout rather than as a menu.
- Not for headings that follow the reader's scroll; use `TableOfContents`. Not for an app's main navigation; use `SidebarNav`.

## Usage

```js
const { LineNav } = window.Iris

h(LineNav, {
  items: [
    { title: 'One session per open document', href: '#session' },
    { title: 'The file stays the truth', href: '#truth' },
  ],
  activeHref: '#truth',
})
```

## Props

| Prop                   | Type                                | Default          | Description                                                       |
| ---------------------- | ----------------------------------- | ---------------- | ----------------------------------------------------------------- |
| `items`                | `{ title: string; href: string }[]` | required         | The links, in order.                                              |
| `activeHref`           | `string`                            | —                | The `href` of the current item; it gets `aria-current="page"`.    |
| `scrollActiveIntoView` | `boolean`                           | `true`           | Scrolls the current item to the middle of its container on mount. |
| `onItemClick`          | `(item, event) => void`             | —                | Called on click, before the browser follows the link.             |
| `label`                | `string`                            | `"On this page"` | The navigation's accessible name.                                 |
| `className`            | `string`                            | —                | Extra classes on the `nav`.                                       |

## Notes

- Each item renders through the `IrisProvider` link component (a plain `<a>` by default, `next/link` if you pass it), which animates with its tick. The link component must forward its ref to the anchor.
- The anchors are a hairline tall with a padded hit area, so the whole row is easy to point at; keyboard focus shows a ring around the title.
- Ticks spring between 24 and 40px; with reduced motion they change at once.
