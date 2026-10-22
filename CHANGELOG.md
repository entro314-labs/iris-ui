# Changelog

## Unreleased

### Added
- Next.js site: a landing page built from Arcade's own blocks, a component catalogue (`/components`) with a page per item (live preview in both themes, install command, import line, guidelines), the brand book (`/brand`) and standalone previews (`/preview/<Name>`).
- shadcn registry served at `/r/<item>.json` (index at `/r/registry.json`): 174 items, installed under `components/arcade/`, with npm dependencies derived from imports. Use the item URL, or register `"@arcade": "<site>/r/{name}.json"` in `components.json`.
- Registry items `foundation` (tokens, fonts, motion variables, focus rules) and `tailwind-theme` (the Tailwind v4 theme the beautiful-ui components need).

### Changed
- Arcade's sources are owned in `src/` (arc-library and beautiful-ui with Arcade's changes applied) instead of being re-patched from upstream clones on every build.
- `SidebarNav` uses lucide icons directly instead of the commercial central-icons set.
- Registry names follow the window.Arcade names: arc-library's `button`, `switch`, `segmented-control`, `code-block` and `chat-composer` are `arc-button`, `arc-switch`, `arc-segmented-control`, `arc-code-block` and `arc-chat-composer`; the plain names are beautiful-ui's.
