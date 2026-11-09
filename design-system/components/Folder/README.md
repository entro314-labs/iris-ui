# Folder

A folder with a tab that holds a few papers: pointing at it tips the flap so the papers peek out, and pressing it swings the flap open and fans the papers out above, where each can be chosen.

## When to use

- A tile for a small set of documents that belong together: a building's paperwork, a project's specs and decisions, a relocation's forms. The folder shows how many there are and what they are before anyone opens it.
- A showcase or empty-ish workspace view, where opening the folder is part of the point.
- Not for long or searchable lists of files; use `TreeView`, `Table` or `SearchList`. Not for a single document; use `Card` or `Item`.

## Usage

```js
const { Folder } = window.Iris

h(Folder, {
  label: 'Roadmap',
  tone: 'series-1',
  items: [
    { title: 'Search', description: 'spec · draft' },
    { title: 'Seat-based pricing', description: 'decision · accepted' },
    { title: 'Add login', description: 'task · doing · p1' },
  ],
  onItemSelect: (item) => openDocument(item.title),
})
```

## Props

| Prop           | Type                                                                | Default     | Description                                                                             |
| -------------- | ------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `label`        | `string`                                                            | –           | Shown on the tab; names the folder button and the group.                                |
| `items`        | `FolderItem[]`                                                      | –           | `{ title, description? }`, front to back. Up to six are shown; three or four read best. |
| `tone`         | `'neutral' \| 'series-1' \| 'series-2' \| 'series-3' \| 'series-4'` | `'neutral'` | Colour of the folder. Papers stay on `surface`.                                         |
| `open`         | `boolean`                                                           | –           | Whether the folder is open, controlled.                                                 |
| `defaultOpen`  | `boolean`                                                           | `false`     | Whether it starts open, uncontrolled.                                                   |
| `onOpenChange` | `(open: boolean) => void`                                           | –           | Called when it opens or closes.                                                         |
| `onItemSelect` | `(item: FolderItem, index: number) => void`                         | –           | With it, each paper of an open folder is a button. Without it, papers are content only. |
| `className`    | `string`                                                            | –           | Extra classes on the root.                                                              |

## Notes

- Size: the folder is 224 × 196 px. Open, the papers fan out up to about 515 px wide, centred on the folder, and rise about 80 px above it; leave that room around it or let it overlap neighbours. The root does not clip.
- Keyboard: the folder is a button with `aria-expanded` that controls the list of papers. Open, Tab moves through the papers (when `onItemSelect` is set) and focus lifts a paper the way hover does. Escape closes the folder and returns focus to it, without closing an enclosing dialog. A press outside also closes it. Closed papers are `inert`.
- Motion: the flap and papers move on a spring with a little overshoot, and the flap bounces off the back panel rather than passing through it. Opening fans the papers out one after another; closing drops them back before the flap swings up. The folder tilts a few degrees toward the pointer and presses in slightly. Touch skips peek and tilt.
- Reduced motion: no tilt, no peek and no press; opening and closing jump straight to the end state.
- Tokens: `neutral` reads `--line-strong` (inside), `--hover-2` (flap) and `--ink-2` (tab text); a `series-*` tone mixes that series into `--surface` for the folder and into `--ink` for the tab text. Papers read `--surface`, `--ink`, `--ink-2`, `--line`, `--line-strong`, `--shadow-card` and `--shadow-raised`; the flap's shade reads `--scrim`, the ground shadow `--scrim-soft`, the focus ring `--accent`.
