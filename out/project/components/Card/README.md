# Card

A bordered surface that groups a title, description, optional media and a footer byline/action, and can open into a larger "quick look".

## When to use
- Browsable collections: projects, templates, articles, case studies.
- When each item has a little more than one line of content plus an owner or action.
- Pass `details` when people need more context without leaving the grid; the card grows into a dialog and morphs back.
- Use **MetricCard** for a single number, a table (**SortableDataTable**) when items must be compared side by side, and **Dialog** for unrelated modal content.

## Usage
```js
const { Card, Avatar, ArcButton } = window.Arcade;

h(Card, {
  title: "Onboarding checklist",
  description: "A five-step flow from invite to first report.",
  media: h("img", { src: cover, alt: "" }),
  avatar: h(Avatar, { name: "Maya Lindqvist", size: "sm" }),
  meta: "Maya Lindqvist",
  status: "Updated 2h ago",
  action: h(ArcButton, { size: "sm", variant: "secondary" }, "Open"),
  details: h(ProjectFacts)   // optional quick look
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — (required) | Heading. With `details` it becomes the button that opens the quick look. |
| `description` | `string` | — | Supporting copy under the title. |
| `media` | `ReactNode` | — | Visual at the top (image, illustration). Zooms slightly while hovered. |
| `avatar` | `ReactNode` | — | Small leading visual in the footer, usually an `Avatar`. |
| `meta` | `ReactNode` | — | Who the card belongs to, e.g. the owner's name. |
| `status` | `string` | — | Short line under `meta`. Changed words rise in and are announced politely. |
| `action` | `ReactNode` | — | Trailing footer control. |
| `details` | `ReactNode` | — | Quick-look content. When set, the card opens into a larger view; Escape or the close button morphs it back. |
| `open` / `defaultOpen` / `onOpenChange` | `boolean` / `boolean` / `(open) => void` | — / `false` | Controlled or uncontrolled quick-look state. |
| `children` | `ReactNode` | — | Extra content rendered after the description. |

## Notes
- The quick look is a Radix Dialog (focus trapped, Escape closes, title and description wired up) and portals to `body`.
- The surface, media, title and byline travel on one spring; under reduced motion the dialog simply fades.
- Long `status` text truncates on a single line; keep it short ("Updated 2h ago").
- Reads `--surface`, `--border`, `--border-strong`, `--shadow-raised`, `--radius-panel`, `--radius-surface`.

Source: arc-library `registry/components/card`
