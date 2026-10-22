# ChangelogFeed

A release notes feed with type filters, expandable entries (with an optional picture or code snippet), a month bar that tracks the scroll position, and an inline subscribe control.

## When to use
- A public or in-app changelog where readers skim titles and open only what they care about.
- When releases mix new features, improvements and fixes and readers want to filter by type.
- Not for a single announcement; use `CtaSection` (banner) or `AnnouncementBar`.
- Not for an activity log of user actions; use a list or `NotificationCenter`.

## Usage
```js
const { ChangelogFeed } = window.Arcade;

h(ChangelogFeed, {
  title: 'Changelog',
  subtitle: 'Arcade 3.8 shipped on October 14, 2026',
  months: [{ key: '2026-10', label: 'October 2026', short: 'Oct' }],
  entries: [{
    id: 'libraries', month: '2026-10', date: 'Oct 14', iso: '2026-10-14', version: '3.8.0', kind: 'new',
    title: 'Shared prompt libraries', summary: 'Save prompts once and reuse them across workspaces.',
    details: ['Pin up to 40 prompts per library.'],
    media: { type: 'code', file: 'webhook.ts', code: 'verify(body, headers, secret)' },
  }],
  endNote: 'That is everything since Arcade 3.5.',
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `entries` | `ChangelogEntry[]` | 14 sample entries | Newest first. `{ id, month, date, iso, version, kind: "new" \| "improved" \| "fixed", title, summary, details: string[], media? }`. `month` must match a `months[].key`. |
| `months` | `ChangelogMonth[]` | Sep to Jun 2026 | `{ key, label, short }`, newest first; drives the month bar and group headings. |
| `title` | `string` | "Changelog" | Heading. |
| `subtitle` | `string` | sample line | One line under the title, such as the latest release. |
| `endNote` | `string` | sample line | Closing line at the end of the list. |
| `defaultOpen` | `string[]` | newest entry | Entry ids open on first render. |
| `className` | `string` | none | Extra class on the section. |

`media` is either `{ type: "photo", src, alt, caption, width?, height? }` (pass `width`/`height` when `src` is a URL; the frame is 16:10, cropped to cover) or `{ type: "code", file, code }` (with a copy button).

## Notes
- Pass your own `entries`: the defaults reference sample photos under `/media/photos/` that are not shipped with Arcade, and use the fictional "Halden" product.
- The list scrolls inside the card; the month bar label rolls to the month at the top and its pills jump to a month (smooth scroll, or instant under reduced motion).
- Filter chips are toggle buttons with `aria-pressed`; the visible count is announced in a polite live region. Entries are disclosure buttons with `aria-expanded` and `aria-controls`.
- The Subscribe pill morphs into an email field and then a confirmation; Escape cancels. It is a UI demo only and has no callback prop, so wire a real subscription by forking the block.
- Reduced motion removes the blur, travel and rolling numbers; panels open without animation.

Source: arc-library `registry/blocks/changelog-feed`
