# ProjectLedger

A project index: stage filters with counts, spotlight cards led by a two-column feature, then a ledger of the rest as rows grouped under headings.

## When to use

- A portfolio, product family or studio page that lists many projects and says honestly how far along each one is.
- When a few projects deserve a card and the rest read best as a dense list.
- Not for posts with dates and authors; use `BlogGrid`. Not for records people sort, select or act on; use `RecordsTable` or `SortableDataTable`.

## Usage

```js
const { ProjectLedger } = window.Iris;

h(ProjectLedger, {
  title: "Products",
  stages: [
    { value: "live", label: "Live", tone: "green", icon: h(CheckIcon) },
    { value: "in-progress", label: "In progress", tone: "accent", icon: h(DashedCircleIcon) },
  ],
  groups: [{ value: "developer", label: "Developer and data tools" }],
  projects: [
    {
      id: "capydb",
      name: "CapyDB",
      tagline: "Managed Postgres where every project runs in its own isolated database cell.",
      stage: "live",
      group: "developer",
      href: "/projects/capydb",
      meta: "capydb.dev",
      spotlight: true,
    },
  ],
});
```

## Props

| Prop            | Type                      | Default                                | Description                                                                                                                                                           |
| --------------- | ------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projects`      | `LedgerProject[]`         | demo products                          | `{ id, name, tagline, stage, group, href, meta?, spotlight? }`. Spotlit projects show as cards, in order; the first leads two columns wide. The rest are ledger rows. |
| `stages`        | `LedgerStage[]`           | Live, In progress, In design, Ideation | `{ value, label, tone, icon? }`, in filter order. `tone` is a `StatusPill` tone; `icon` is the pill's glyph. A stage with no projects gets no filter.                 |
| `groups`        | `LedgerGroup[]`           | four product groups                    | `{ value, label, description? }`: the ledger headings, in order. A group with no rows in the current filter is hidden.                                                |
| `title`         | `string`                  | `"Products"`                           | The block heading.                                                                                                                                                    |
| `description`   | `string`                  | —                                      | One or two sentences under the heading.                                                                                                                               |
| `allLabel`      | `string`                  | `"All"`                                | Label of the filter that shows every stage.                                                                                                                           |
| `onStageChange` | `(stage: string) => void` | —                                      | Called with the stage `value`, or `"all"`.                                                                                                                            |
| `className`     | `string`                  | —                                      | Extra classes on the section.                                                                                                                                         |

## Notes

- Links: cards and rows render through the Iris link provider, so `IrisProvider link={Link}` gives them client-side navigation; without it they are plain anchors.
- Filter: a `SegmentedControl` of pressed or unpressed buttons with the count beside each label; arrow keys move between stages. A new filter fades the index in.
- Stages never rest on colour alone: every pill carries the stage name and its own glyph (pass `icon` per stage), and the row dot is decorative.
- Hover and keyboard focus draw a 2px accent edge across the top of a card from the left and nudge its arrow; rows tint and nudge their arrow. Under reduced motion the edge and the arrow change without moving.
- Layout follows its own width: two card columns above 680px, a two-column ledger with headings on the left above 860px, and rows drop the meta below 760px and the tagline below 540px.
- Demo stages come from each product's own files: a public site is Live, a stated status (public alpha, private beta, in design, early repo) is kept as the meta note, anything without either is In progress. No traction numbers.
- Reads `--surface`, `--line`, `--line-soft`, `--hover`, `--ink`, `--ink-2`, `--ink-3`, `--accent` and the StatusPill tones.
