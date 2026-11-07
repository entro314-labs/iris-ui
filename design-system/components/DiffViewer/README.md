# DiffViewer

A unified diff of two texts, with unchanged lines folded away, a `+N −M` count and optional toggles that keep or leave out each change.

## When to use

- Showing what an edit does to a document or file: a proposed agent write, a version in a history, two versions that collided.
- Letting someone take part of a change: with `selectable`, each changed run is a toggle, and `applyHunks` rebuilds the text from the kept ones.
- Use `CodeBlock` with `diff` for a short, hand-written code diff that people read and copy, with syntax colouring and word-level highlights you supply. Use DiffViewer when you have two texts (or a computed diff) and want it computed, word highlights included, folded and, if needed, picked apart. Both share the same row look and word highlight.
- Use `DiffTable` for changes to table rows rather than lines of text.

## Usage

```js
const { DiffViewer, lineDiff, diffHunks, applyHunks } = window.Iris

h(DiffViewer, { title: 'docs/specs/search.md', before: onDisk, after: proposed })

// Pick changes, then rebuild the text from the kept ones.
const hunks = diffHunks(lineDiff(onDisk, proposed))
h(DiffViewer, { before: onDisk, after: proposed, selectable: true, kept, onSelectionChange: setKept })
const body = applyHunks(onDisk, hunks, kept)
```

## Props

| Prop                | Type                                                                                          | Default                | Description                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| `before`            | `string`                                                                                      | notdocs "Search" spec  | The old text.                                                                                  |
| `after`             | `string`                                                                                      | the spec after an edit | The new text.                                                                                  |
| `lines`             | `{ type: "ctx" \| "add" \| "del"; text: string; old: number \| null; cur: number \| null }[]` | —                      | A precomputed diff, used instead of `before` and `after`. It may start partway through a file. |
| `title`             | `string`                                                                                      | —                      | File name or title in the header.                                                              |
| `context`           | `number`                                                                                      | `2`                    | Unchanged lines kept around each change. Longer unchanged runs fold into "N unchanged lines".  |
| `selectable`        | `boolean`                                                                                     | `false`                | Each changed run becomes a toggle button that keeps or leaves out that change.                 |
| `kept`              | `number[]`                                                                                    | every change           | Indices of the kept changes, to control the selection.                                         |
| `onSelectionChange` | `(kept: number[]) => void`                                                                    | —                      | Called with the kept indices after each toggle.                                                |
| `maxHeight`         | `number \| string`                                                                            | —                      | Height at which the lines scroll inside the frame.                                             |
| `view`              | `"unified" \| "split"`                                                                        | `"unified"`            | One column, or the old text on the left and the new on the right.                              |
| `onLineComment`     | `(line: DiffLine) => void`                                                                    | —                      | Shows a + in each line's gutter on hover or focus. Not with `selectable`.                      |
| `comments`          | `{ id, side: 'old' \| 'new', line, content }[]`                                               | —                      | Notes shown under the lines they belong to.                                                    |
| `labels`            | `Partial<{ hint; unchanged(count); hide(count); change(index, total); empty }>`               | English                | Text the viewer shows.                                                                         |

Pure helpers, also on `window.Iris`: `lineDiff(before, after)` (line-level LCS diff), `diffHunks(lines)` (the changed runs, each with its place in the old text and its removed and added lines), `diffStat(lines)` (`{ added, removed }`), `wordDiff(before, after)` (the pieces of a changed line and its replacement, or null when they share less than a third of their words) and `applyHunks(before, hunks, kept)` (the old text with only the kept hunks applied: all kept gives `after`, none gives `before`).

## Notes

- Split view pairs the n-th removed line of a run with its n-th added line, each side numbered from its own text, and fills the side with fewer lines with a blank inset cell. Folds, word-level highlights and per-change toggles work in both views.
- Comment anchors: with `onLineComment`, a + appears in the gutter of the line under the pointer or focus and is named "Comment on new line 12". `comments` render as notes under their line, in the column of their side in split view.
- Accessibility: the frame is a labelled `section`; the count reads "N added, M removed". Changed lines carry hidden "Added:" and "Removed:" prefixes, and removals have a hatched bar, so a change reads without colour. Each toggle is a `button` with `aria-pressed` (pressed means kept), named "Change 2 of 3." followed by its lines. A left-out change dims, loses its tick and strikes through its added lines. Folds are buttons with `aria-expanded`. A diff capped by `maxHeight` is focusable so the keyboard can scroll it.
- Motion: an opened fold grows to its height and the tick pops in and out; both are instant under reduced motion.
- Unified view only. Within each change, the n-th removed line is compared word by word with the n-th added line, and the words that differ are highlighted; lines that share less than a third of their words keep only the row tint. A left-out change drops its word highlights. Long lines wrap.
- Reads `--green`, `--green-tint`, `--red`, `--red-tint`, `--accent`, `--ink-*`, `--line` and `--line-soft`.
