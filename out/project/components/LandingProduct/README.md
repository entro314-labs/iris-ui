# LandingProduct

A product marketing home page in uiarc.dev's structure, assembled from Arcade blocks and live components: announcement bar, header, centered hero, a grid of live examples, counters, an animated-title feature, FAQ, closing CTA and footer.

## When to use
- The home page of a product or library built on Arcade.
- Not for a component catalogue — use `LandingGallery`.

## Section order
1. `AnnouncementBar` — one message, one action.
2. `SiteHeader` (`variant: "simple"`, `brand: { name }`) — 4–6 nav items, `Sign in` + one primary action.
3. `HeroSection` (`variant: "centered"`, your `title`) — headline in `display-1`/`display-hero`, one-sentence description, primary + secondary action, up to three `meta` facts.
4. **Every example is live** — section head (`display-2` heading left, 15px `ink-2` lede right, max 420px) over a 3-column grid of cards: `surface`, `radius-window`, `shadow-card`; stage on `canvas` above a caption (13px/600 title, 12.5px `ink-2` line). Let a chart span two columns.
5. **Components, then complete blocks** — three `AnimatedCounter` panels.
6. **Feature row** — copy on the left (300px), a live demo on `canvas` on the right (here `InViewTitle` switched by `SegmentedControl`).
7. `FaqSection` (`variant: "accordion"`) — 4–6 questions, a contact row.
8. `CtaSection` (`variant: "centered"`, `faces: []`) — one action, a short note.
9. `SiteFooter` (`variant: "columns"`) — pass `socials`, `status` and `newsletter` explicitly (they have demo defaults).

## Composition rules
- Content column max 1120px with 32px gutters; sections 64px apart.
- Display headings in Geist (`display-*` styles), everything else Inter.
- Live demos only — no screenshots, no third-party logos; brand in plain type until you have a mark.

Source: structure of uiarc.dev's home page; blocks from arc-library `registry/blocks/*`, demos from both libraries (showcase page, not a bundle export).
