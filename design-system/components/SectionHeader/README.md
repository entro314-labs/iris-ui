# SectionHeader

A heading unit: a small arc mark, an optional index and a sentence-case eyebrow on a hairline, then a display title with an optional standfirst.

## When to use

- The opening of a section on a landing page, docs page or long report (`level="section"`, an h2), where the eyebrow names the section and the standfirst says what it holds.
- The top of a content page (`level="page"`, an h1) with a marker such as a version pill and an action row under the standfirst.
- Not for the header of an app screen that should stay reachable while scrolling; use `PageHeader`, which folds into a compact bar and carries tabs.
- Not for an animated title on its own; use `InViewTitle`, which reveals the title text as it scrolls in and can sit inside any layout.

## Usage

```js
const { SectionHeader, StatusPill, Button } = window.Iris;

h(SectionHeader, {
  index: "01",
  eyebrow: "Pricing",
  title: "Plans from $3.99/mo, first month free",
  description: "Vibe for a side project, Ship for production with 7-day point-in-time restore.",
});

h(SectionHeader, {
  level: "page",
  eyebrow: "notdocs",
  marker: h(StatusPill, { tone: "green" }, "Version 1.5.0"),
  title: "Keep your docs where your code is",
  actions: h(Button, { variant: "primary" }, "Start for free"),
});
```

## Props

| Prop          | Type                  | Default     | Description                                                                                                               |
| ------------- | --------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `title`       | `string`              | required    | The heading text.                                                                                                         |
| `eyebrow`     | `string`              | required    | A short sentence-case label on the top row.                                                                               |
| `index`       | `string`              | —           | A plain position marker before the eyebrow, such as `"01"`.                                                               |
| `description` | `ReactNode`           | —           | The standfirst. In a section it sits beside the title, bottom-aligned, on containers 720px and wider, and under it below. |
| `level`       | `"section" \| "page"` | `"section"` | `section` is an h2 with a hairline closing the top row; `page` is a larger h1 with the standfirst under the title.        |
| `mark`        | `boolean`             | `true`      | Shows the arc glyph at the start of the top row.                                                                          |
| `marker`      | `ReactNode`           | —           | Page only: a badge or pill beside the eyebrow.                                                                            |
| `actions`     | `ReactNode`           | —           | Page only: buttons or links under the standfirst.                                                                         |
| `id`          | `string`              | —           | Id of the heading, for `aria-labelledby` on the surrounding section.                                                      |
| `className`   | `string`              | —           | Extra classes on the root.                                                                                                |

## Notes

- Accessibility: the title is a real h2 or h1; the mark and the hairline are hidden from assistive technology. Pass `id` and point the section's `aria-labelledby` at it.
- Layout follows the width of the container, not the viewport, so it behaves the same in a sidebar or a full-width page.
- Motion: the arc draws once the first time the header scrolls into view. With reduced motion it is drawn from the start. Server rendered marks draw on their own after 2.4s if scripts are late.
- Reads `--accent`, `--accent-ink`, `--ink`, `--ink-2`, `--line` and the display font.
