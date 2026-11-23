# TableOfContents

An article with its section headings listed beside it, the one being read marked by a highlight that glides along as the article scrolls. The minimap variant shrinks the list to a column of dashes that opens it on demand.

## When to use

- Long documentation pages, specs and runbooks, where readers jump between sections and need to see where they are.
- Inside a scrolling panel (pass `scrollContainer`) or on a page that scrolls as a whole.
- Not for moving between pages or views; use `SidebarNav`, `Tabs` or `Breadcrumb`. Not for a short article with two or three sections; the headings alone are enough.

## Usage

```js
const { TableOfContents, collectHeadings } = window.Iris

function Doc() {
  const frame = React.useRef(null)
  const [headings, setHeadings] = React.useState([])
  React.useLayoutEffect(() => setHeadings(collectHeadings(frame.current)), [])
  return h(
    TableOfContents,
    { headings, scrollContainer: frame },
    h(
      'div',
      { ref: frame, style: { height: 480, overflowY: 'auto' } },
      h('h2', { id: 'one-session' }, 'One session per open document'),
      h('p', null, 'A document open in more than one browser is one shared session.'),
      h('h3', { id: 'why-server-writes' }, 'Why the server writes'),
      h('p', null, 'A browser can close mid-sentence.'),
    ),
  )
}
```

## Props

| Prop              | Type                                            | Default          | Description                                                                                                                                                               |
| ----------------- | ----------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `headings`        | `{ id: string; text: string; level: 2 \| 3 }[]` | required         | The headings in document order. Each `id` matches a heading element; level 3 nests under the h2 before it.                                                                |
| `children`        | `ReactNode`                                     | required         | The article. It sits beside the list, or below the folded list in a narrow container.                                                                                     |
| `scrollContainer` | `RefObject<HTMLElement \| null>`                | —                | The element the article scrolls in. Leave it out when the page scrolls.                                                                                                   |
| `label`           | `string`                                        | `"On this page"` | Name of the list, shown above it, on the folded summary and as the `nav` label.                                                                                           |
| `variant`         | `"list" \| "minimap"`                           | `"list"`         | `list` shows the headings beside the article. `minimap` shows a dash per heading (the current one in full ink, subsections shorter) that opens the list over the article. |
| `className`       | `string`                                        | —                | Extra classes on the root.                                                                                                                                                |

`collectHeadings(container)` reads the `h2` and `h3` elements inside `container` into `headings`. A heading without an id gets one made from its text, written onto the element.

## Notes

- The current heading is the last one whose top has passed a line 20% down the scrolling area. Over the last screen of scrolling the line slides down to the bottom, so the headings of a short last section become current in turn and the last one is current at the end. A clicked entry stays current until the reader scrolls on their own, since near the end its heading cannot reach the line.
- Choosing an entry scrolls the container (or the page) to its heading, smoothly or at once under reduced motion, and pushes `#id` to the address. Modified clicks open the link as usual.
- Below a container width of 36rem the list folds into a native `<details>` "On this page" above the article. The fold is a container query, so it follows the space the component has, not the window.
- Accessibility: a `nav` labelled with `label`, nested ordered lists, and `aria-current="location"` on the current link. The current entry also changes weight and gets a highlight with an accent edge, so it does not rely on colour.
- Minimap: hovering the dashes opens the list at once, and it closes 150 ms after the pointer leaves both. A click, Enter or Space opens it and moves focus to the first entry; it then stays until Escape, a click outside or a choice. The dashes are a button named by `label` with `aria-expanded`.
- Sticky bars: the list sticks `--toc-top` below the top of its scrolling area (1.5rem by default); set the variable on the root to clear a sticky header. A chosen heading lands below its own `scroll-margin-top`.
- Motion: the highlight glides between entries with the `morph` spring; with reduced motion it moves at once.
- Reads `--ink`, `--ink-2`, `--hover`, `--accent`, `--line` and `--surface`.
