# BlogGrid

A blog index with a featured post, a category filter, a grid of post cards, pagination and an in-place reader that opens a post without leaving the page.

## When to use
- The index page of a blog, journal, changelog essays or customer stories.
- When posts have a cover image, a category, an author and a reading time.
- Not for release notes with versions and dates per change: use `ChangelogFeed`.
- Not for a short "latest posts" strip in a footer or sidebar; render a simple list instead.

## Usage
```js
const { BlogGrid } = window.Arcade;

h(BlogGrid, {
  title: 'Journal',
  description: 'Product news, design notes and engineering deep dives.',
  categories: ['Product', 'Design', 'Engineering', 'Company'],
  posts: [{
    id: 'citations', featured: true, category: 'Product', date: '2026-10-14', readTime: 6,
    author: { name: 'Maya Okafor', role: 'Product lead', avatar: '/people/maya.jpg' },
    title: 'Why every answer now shows its sources',
    excerpt: 'We stopped asking people to trust the model.',
    image: { src: '/covers/citations.jpg', alt: 'Answer card with a highlighted source' },
    body: ['First paragraph.', 'Second paragraph.'],
  }],
  pageSize: 6,
  getHref: undefined, // pass (post) => `/blog/${post.id}` to link out instead of the reader
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `title` / `description` | `string` | "Journal", sample line | Heading and supporting text. |
| `posts` | `BlogPost[]` | 13 sample posts | `{ id, title, excerpt, category, date (ISO), readTime (minutes), author: { name, avatar?, role? }, image?: { src, alt }, body?: string[], featured? }`. |
| `categories` | `string[]` | Product, Design, Engineering, Company | Filter labels in order; "All" is added in front. |
| `category` / `defaultCategory` / `onCategoryChange` | `string` | `"All"` | Active category (controlled / uncontrolled). |
| `page` / `defaultPage` / `onPageChange` | `number` | `1` | One-based page (controlled / uncontrolled). |
| `pageSize` | `number` | `6` | Cards per page below the featured post. |
| `showFeatured` | `boolean` | `true` | Shows the newest post of the current filter as a large card on page one. |
| `getHref` | `(post) => string` | none | When set, cards are links and the in-place reader is off. |
| `onPostOpen` | `(post) => void` | none | Called when a post opens, from a link or the reader. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- Always pass `posts`: the defaults use sample photos and portraits under `/media/` that are not shipped with Arcade, so they would render as broken images.
- An author without `avatar` shows a plain placeholder circle (no initials).
- The reader morphs the card image into the article header (shared layout); reduced motion replaces the morph with a fade.
- Dates are formatted from the ISO string; posts are sorted newest first.

Source: arc-library `registry/blocks/blog-grid`
