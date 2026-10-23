# Changelog

## Unreleased

### Added

- Iris UI site at irisui.dev: a landing page built from the system's own blocks, a component catalogue (`/components`) with a page per item (live preview in both themes, install command, import line, guidelines), the brand book (`/brand`) and standalone previews (`/preview/<Name>`).
- shadcn registry at `/r/<item>.json` (index at `/r/registry.json`): 171 items that install under `components/iris/`. Use an item's URL, or register `"@iris": "https://irisui.dev/r/{name}.json"` in `components.json`.
- `foundation` registry item: tokens, fonts, the Tailwind theme, motion variables, focus rules and keyframes in one import. `strict.css` (optional) removes Tailwind's default palette.
- Docs sidebar on the catalogue, component pages and brand book: every component by group, the blocks and the brand book's sections, with a filter; a drawer on narrow screens.
- The brand book shows its tokens: colour swatches in both themes with WCAG contrast, type specimens, the spacing and control-height scales, radii, pills in use, shadows in both themes, easing curves and durations you can run, focus rings and the icon sizes.
- Visual regression checks for every component card (`pnpm visual:baseline`, `pnpm visual:check`).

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

### Removed

- The legacy token aliases (`foreground`, `border`, `surface-muted`, `success`…); use the primary names (`ink`, `line`, `hover`, `green`…).
