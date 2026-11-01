# CtaHorizon

The horizon layout of `CtaSection`: a closing band that stays dark in both themes, with an eyebrow, a large title, a line of copy and two actions over an arc drawn across its foot.

## When to use

- The last section before the footer of a landing page, where the page should end on one clear invitation and a change of tone.
- Not inside an app screen or between content sections; use `CtaSection` with `variant="centered"` or `"split"`, or `"banner"` for one line.

## Usage

```js
const { CtaSection } = window.Iris;

h(CtaSection, {
  variant: "horizon",
  eyebrow: "Start writing",
  title: "Your docs, in the repository they describe",
  description:
    "Pages, tasks and decisions are markdown files that you and your agents edit side by side. Free for 1 seat.",
  primaryAction: { label: "Start for free", href: "/signup" },
  secondaryAction: { label: "Read the docs", href: "/docs" },
});
```

## Props

The `CtaSection` props that apply to this layout:

| Prop              | Type                | Default           | Description                                                                                            |
| ----------------- | ------------------- | ----------------- | ------------------------------------------------------------------------------------------------------ |
| `variant`         | `"horizon"`         | `"centered"`      | Selects this layout.                                                                                   |
| `eyebrow`         | `string`            | `"Start writing"` | A short sentence-case label above the title.                                                           |
| `title`           | `string`            | sample copy       | The h2.                                                                                                |
| `description`     | `string`            | sample copy       | One or two sentences under the title.                                                                  |
| `primaryAction`   | `CtaAction`         | sample action     | `{ label, href?, onClick?, confirmedLabel? }`. With neither `href` nor `onClick` it confirms in place. |
| `secondaryAction` | `CtaAction \| null` | sample action     | `null` hides it.                                                                                       |
| `className`       | `string`            | —                 | Extra classes on the section.                                                                          |

## Notes

- The section sets `data-theme="dark"`, so every token inside it, buttons included, takes its dark value whatever the page theme.
- The glow, arc and dot are decorative and hidden from assistive technology; the section is labelled by its title.
- Motion: the arc draws itself the first time the band scrolls into view and the dot rises above it once it is drawn. With reduced motion both are there from the start. Server rendered bands draw on their own after 2.4s if scripts are late.
- Reads `--page`, `--ink`, `--ink-2` and `--accent` (glow, arc).
