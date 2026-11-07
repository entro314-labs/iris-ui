# Bookshelf

A row of books on their spines that turn in 3D to show a cover, pushing their neighbours aside, one open at a time; the book lifts on hover and focus, and snaps with a fade under reduced motion.

## When to use

- A small, browsable collection where each item has a face worth showing: a project's documents, a reading list, a set of guides.
- A showcase or an about page, where the turn itself is part of the point.
- Not for long or searchable lists; use `Table`, `Item` or `SearchList`. Not for content people must compare side by side.

## Usage

```js
const { Bookshelf, BookshelfItem, BookshelfTrigger, BookshelfSpine, BookshelfCover } = window.Iris

h(
  Bookshelf,
  { defaultValue: 'search', 'aria-label': 'notdocs documents' },
  h(
    BookshelfItem,
    { value: 'search', spineWidth: 40, coverWidth: 150, style: { height: 214 } },
    h(
      BookshelfTrigger,
      null,
      h(BookshelfSpine, { style: tone }, h('span', { style: vertical }, 'Search')),
      h(BookshelfCover, { style: tone }, 'spec', h('span', null, 'Search'), 'draft · stelios'),
    ),
  ),
)
```

## Props

**Bookshelf**

| Prop            | Type                              | Default | Description                                 |
| --------------- | --------------------------------- | ------- | ------------------------------------------- |
| `value`         | `string \| null`                  | –       | The open book, controlled.                  |
| `defaultValue`  | `string \| null`                  | `null`  | The book open on first render.              |
| `onValueChange` | `(value: string \| null) => void` | –       | Called on open and close, `null` when none. |

**BookshelfItem**

| Prop         | Type     | Default   | Description                                   |
| ------------ | -------- | --------- | --------------------------------------------- |
| `value`      | `string` | generated | Identifies the book.                          |
| `spineWidth` | `number` | –         | Spine thickness in px: the width when closed. |
| `coverWidth` | `number` | –         | Cover width in px: the width when open.       |

Set each item's height with `style` or a class. `BookshelfTrigger` is the button; put one `BookshelfSpine` and one `BookshelfCover` in it, both `span`s you colour yourself. The open item carries `data-open`.

## Notes

- The turn and the lift run on the `smooth` spring and are written straight to the element, so a frame never re-renders React. Each face carries its own shade, darkest when it faces away.
- Keyboard: Enter or Space turns the focused book, Escape closes the open one. Keyboard changes snap instead of turning. The cover is `inert` while it faces away; the spine names the book.
- Reduced motion: no turn and no lift; the book swaps in place with a 160 ms fade.
- Spines and covers are square-cornered, like books. Colour them with `series-*`, `accent`, `ink` or `surface`, and check text contrast in both themes.
