# PageHeader

A project page header with breadcrumb, status, team and actions that folds into a compact bar as the page scrolls, over tabs whose counts roll when they change.

## When to use
- The top of a detail page in an app (a project, customer or document) with a few sections as tabs.
- When the page is long and the title should stay reachable without taking the whole screen.
- Not for a marketing site navigation bar: use `SiteHeader`.
- Not for tabs on their own: use `Tabs`.

## Usage
```js
const { PageHeader } = window.Arcade;

h(PageHeader);
```

## Props
PageHeader takes no props. It is a complete, self-contained page frame (980 px wide at most, 640 px tall) with its content authored in the source:

| Content | Value in the source |
|---|---|
| Breadcrumb | Northline / Projects / Checkout redesign |
| Status | On track, or Archived after the overflow menu's "Archive project" |
| Actions | Follow, Share update, overflow menu, New issue |
| Tabs | Overview, Issues, Updates, Files, each with a count |

To use it with your own data, copy the block and replace its sample constants.

## Notes
- The frame scrolls internally; past 16 px the intro collapses and the bar condenses. Selecting a tab keeps the header condensed if it already was.
- Tabs are Radix Tabs (arrow keys move between tabs). The overflow menu has a highlight that glides between items.
- Sample people use portraits from `/media/people/*.jpg`, which are not shipped with Arcade. Avatars fall back to initials, but the browser logs a failed request for each portrait; this is the cause of the console errors in the render check.
- Reduced motion turns the folding, rolling counts and row transitions into instant changes.

Source: arc-library `registry/blocks/page-header`
