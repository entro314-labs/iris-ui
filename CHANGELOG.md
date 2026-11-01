# Changelog

## Unreleased

### Added

- Iris UI site at irisui.dev: a landing page built from the system's own blocks, a component catalogue (`/components`) with a page per item (live preview in both themes, install command, import line, guidelines), the brand book (`/brand`) and standalone previews (`/preview/<Name>`).
- shadcn registry at `/r/<item>.json` (index at `/r/registry.json`): 183 items that install under `components/iris/`. Use an item's URL, or register `"@iris": "https://irisui.dev/r/{name}.json"` in `components.json`.
- `foundation` registry item: tokens, fonts, the Tailwind theme, motion variables, focus rules and keyframes in one import. `strict.css` (optional) removes Tailwind's default palette.
- Docs sidebar on the catalogue, component pages and brand book: every component by group, the blocks and the brand book's sections, with a filter; a drawer on narrow screens.
- The brand book shows its tokens: colour swatches in both themes with WCAG contrast, type specimens, the spacing and control-height scales, radii, pills in use, shadows in both themes, easing curves and durations you can run, focus rings and the icon sizes.
- Visual regression checks for every component card (`pnpm visual:baseline`, `pnpm visual:check`).
- `LevelBars`: a row of rising bars that reads a level on a short, fixed scale, raised one after another as it scrolls into view.
- `LevelDial`: a semicircle dial for picking a level on a short named scale. The needle sweeps to your choice, the level buttons are a keyboard-operable radio group, and content for each level crossfades in below.
- `SignalLine`: a decorative waveform with a gradient stroke, soft glow and faded fill that draws itself once and then breathes, for use behind a heading or as a thin separator.
- `WaveDivider`: a decorative band of three slow, drifting swells that separates two sections and stands still under reduced motion.
- `SectionHeader`: a heading unit with a drawn arc mark, an optional index and eyebrow on a hairline, and a display title with a standfirst beside or under it, for sections (h2) or pages (h1 with a marker and actions).
- `PhotoPrints`: two or three pictures shown as tilted paper prints that settle in on view and straighten a little on hover or focus.
- `Terminal`: a terminal window that types out a transcript of commands, output and status lines once, with an optional input line that runs your own commands.
- `CompatibilityScore`: a match score between two people. A ring shows the percentage and its band in words, bars show the weighted factors behind it, an explain panel gives the weighting, and optional side-by-side profiles tick the traits they share.
- `CaptureBuckets`: a quick-capture field over columns of notes. Enter adds a note to the chosen bucket, and each note moves to another bucket or is removed from its own menu, travelling between columns as it moves.
- `PathDiagram`: a goal at the top, parallel paths beneath it and a shared start, joined by connectors that draw from the start up to the goal and fold into a single spine on narrow widths.
- `FeatureBento` block: a feature grid of cards in large, wide, tall and small spans, each with an eyebrow, title, text and a visual built from components, collapsing to one column on phones.
- `ProjectLedger` block: a project index with stage filters and counts, spotlight cards led by a two-column feature, and a ledger of rows grouped under headings.
- `CtaSection` `variant="horizon"`: a closing band that stays dark in both themes, with an eyebrow, title, text and two actions over a glowing arc that draws itself in view.
- `StatusPill` takes an `icon` that replaces its dot, so states placed side by side differ by shape as well as colour.
- `DropdownMenu` takes `iconOnly` for a small round icon trigger, with `label` as its accessible name, for a row's own menu.

### Changed

- Every component and block is styled with Tailwind v4 utilities on the Iris UI tokens; there are no CSS modules left.
- One component per job: `Button`, `Switch`, `SegmentedControl` and `CodeBlock` each have a single implementation. `Button` gains the `accent`, `success` and `quiet` variants and the `xs` size. `CodeBlock` takes `code`, `lines` or `diff`.
- The chat panel component is `ChatPanel` (was `ChatComposer`); the link and image provider is `IrisProvider`.
- Demo content across all components comes from our products (MyRoomie, CapyDB, notdocs, ErmisAI, Anasa, OpsisID, Entrolytics and others).
- `SidebarNav` uses lucide icons instead of a commercial icon set; `AgentScreen` and `LoadingState` no longer load media from outside hosts by default.
- Everything pressable is pill-shaped: buttons, calls to action, tabs, segmented controls, toggle and filter chips, pagination and icon buttons (icon-only buttons are circles; `Button` sizes itself square when its only child is an icon). The shape comes from one new token, `radius-button` (`rounded-button`); fields, menus, cards and panels keep their radii.
- Placeholder pictures in the demos switch to dark tones in dark mode.

### Fixed

- `MoneyInput` starts on the first of `currencies` when no `currency` or `defaultCurrency` is given (it showed USD).
- `Slider`'s rolling readout no longer produces duplicate React keys for labels such as "30 requests / 10 s".
- `ColorPicker`'s contrast readout truncates instead of rounding, so it never shows 4.50 beside a grade that 4.499 earned.
- `StreamingText` keys its sources by domain and name, so two sources from one domain no longer collide.
- `AnnouncementBar` and `FaqSection` hydrate without mismatches when the visitor prefers reduced motion.
- `SlotText` measures each character again once web fonts finish loading; reels measured in the fallback font kept its wider spacing.
- `TaskRows` lands on its settled state at once when the visitor prefers reduced motion, instead of playing the status run on timers.

### Removed

- The legacy token aliases (`foreground`, `border`, `surface-muted`, `success`…); use the primary names (`ink`, `line`, `hover`, `green`…).
