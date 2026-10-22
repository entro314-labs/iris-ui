# Changelog

## Unreleased

### Added

- Iris UI site at irisui.dev: a landing page built from the system's own blocks, a component catalogue (`/components`) with a page per item (live preview in both themes, install command, import line, guidelines), the brand book (`/brand`) and standalone previews (`/preview/<Name>`).
- shadcn registry at `/r/<item>.json` (index at `/r/registry.json`): 171 items that install under `components/iris/`. Use an item's URL, or register `"@iris": "https://irisui.dev/r/{name}.json"` in `components.json`.
- `foundation` registry item: tokens, fonts, the Tailwind theme, motion variables, focus rules and keyframes in one import. `strict.css` (optional) removes Tailwind's default palette.
- Visual regression checks for every component card (`pnpm visual:baseline`, `pnpm visual:check`).

### Changed

- Every component and block is styled with Tailwind v4 utilities on the Iris UI tokens; there are no CSS modules left.
- One component per job: `Button`, `Switch`, `SegmentedControl` and `CodeBlock` each have a single implementation. `Button` uses the rounded control style and gains the `accent`, `success` and `quiet` variants and the `xs` size. `CodeBlock` takes `code`, `lines` or `diff`.
- The chat panel component is `ChatPanel` (was `ChatComposer`); the link and image provider is `IrisProvider`.
- Demo content across all components comes from our products (MyRoomie, CapyDB, notdocs, ErmisAI, Anasa, OpsisID, Entrolytics and others).
- `SidebarNav` uses lucide icons instead of a commercial icon set; `AgentScreen` and `LoadingState` no longer load media from outside hosts by default.

### Removed

- The legacy token aliases (`foreground`, `border`, `surface-muted`, `success`…); use the primary names (`ink`, `line`, `hover`, `green`…).
