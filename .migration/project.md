# project

2026-11-09, whole-project migration from Radix UI to Base UI (`@base-ui/react` 1.9.0) on branch `migrate/base-ui`, transformation engine throughout (hand-rolled Radix compositions; the repo has no shadcn style, so no golden pairs). One commit and one report per component; this file covers the dependency swap, the app-code sweep and the final checks.

## Changed

- Dependencies: `@base-ui/react@1.9.0` added; the nine `@radix-ui/react-*` packages (accordion, checkbox, dialog, dropdown-menu, popover, select, switch, tabs, tooltip) removed with `pnpm remove`; `pnpm-lock.yaml` has no `radix` entry. The registry build derives item dependencies from imports: `node scripts/registry/build.mjs` → 275 items, 27 list `@base-ui/react`, none list `@radix-ui` (`public/r` is generated, not committed).
- Shared code touched outside the per-component reports: `src/lib/use-pointer-focus.ts` (Base UI `initialFocus`/`finalFocus` callbacks replace the Radix handlers; pointer-close return focus runs in a microtask; a popup that opens on its own, with no interaction type, focuses its first control as before and hands its return focus to Base UI), `src/registry/components/button/button.tsx` (the no-press-scale guard reads `data-popup-open` instead of `data-state`), `src/lib/tab-strip.tsx`, `src/registry/components/tab-groups/tab-groups.tsx`, consumer call sites in `checkbox-group`, `records-table`, `signup-form`, `property-panel`, `compatibility-score`, `src/site/sidebar.tsx`, and the demos `Popover`, `Tooltip`, `Checkbox`, `Dialog`, `Drawer`, `BottomSheet`, `ConflictResolver` (`asChild` → `render`; the tooltip demo's hover simulation dispatches mouse events).
- `src/styles/animations.css`: the no-op exit keyframes that only held Radix's unmount are gone (`popover-exit`, `tooltip-exit`, `dropdown-menu-exit`, `split-button-menu-exit`, `button-group-menu-exit`, `floating-button-group-tip-exit`, `page-header-menu-exit`). The token audit reports 329 files clean.
- Component READMEs (`design-system/components/<Card>/README.md`) that described the Radix API now describe the Base UI one: `asChild` → `render` in the usage samples, `onOpenAutoFocus`/`onEscapeKeyDown` → `initialFocus`/`finalFocus`/`onOpenChange`, `forceMount` → `keepMounted`, `activationMode` → `activateOnFocus`, `indeterminate` as a prop, the tooltip's accessible-name note, and "Built on Base UI …" in the accessibility notes.
- `CHANGELOG.md`: an Unreleased "Changed" entry describing the primitive swap and the call-site differences.
- `.nope/interact.mjs` (ignored helper): takes the same two-slot browser lock as `scripts/visual/snap.mjs`.

App-code sweep: `grep -rn "radix-ui\|@radix-ui\|asChild\b\|onCloseAutoFocus\|onOpenAutoFocus\|--radix-" src design-system/components/*/preview.html` → only `Button`'s own `asChild`-free API and `wheel-picker/use-controllable-state.ts` (a source URL in a comment, unrelated). `data-[state=` usages that remain are the components' own attributes, not Radix ones.

Final checks (all on the finished branch): `tsc --noEmit --incremental false` clean; `next build` succeeds (only the known "Failed to load dynamic font" lines from the OG images); `oxlint --type-aware` reports 0 errors (312 warnings, all pre-existing in untouched files such as `src/site/brand/visuals.tsx`; the four errors the migration introduced in `button-group`, `card`, `tabs`, `arc-tabs` were fixed); `node scripts/audit/tokens.mjs` clean.

## Left alone

- Not Radix, never touched: `wheel-picker`, `disclosure` (shares `collapse-motion` with accordion), every other component.
- Visual baselines: Badge, Avatar, ChipRow, RecordsTable, ConflictResolver, ShareMenu, ArcTabs, SwipeActions, ButtonGroup (dark), Drawer (dark), Card, ApiKeyField, ModelPicker, TableOfContents differ from `dist/visual/baseline` only in text metrics (badge, caption, heading and mono sizes, a few px of page height). Evidence that this is not the branch: the reflog shows the baselines were taken 2026-11-08 19:19–19:23 on main `b385d76` and nothing was committed after them; `git diff main -- src/registry/components/badge src/registry/components/avatar src/styles` on this branch is the keyframe removals only; the untouched `Badge` and `Avatar` cards fail the same way. Left for the user to root-cause (likely the harness's font loading at baseline time) and re-baseline.
- `BottomSheet` light (64%) and `Drawer` light (51%): the scrim is dimmed in the current render and absent in the baseline. Verified against main itself: a worktree of `b385d76` with its own install, served on :3101, renders the same dim under reduced motion (scrim opacity 1 for Drawer, 0.78 for BottomSheet, same focused element) as the branch on :3100, so those two baselines never matched main. Re-baseline.
- `Select` light: 0.24% (the open demo now shows a scroll arrow because Base UI caps the list at the viewport).
- Full suite (`node scripts/visual/snap.mjs check`, 272 cards × 2 themes): 163 failing. 94 are page-height-only failures and the rest are 0.2–4% text-metric diffs on cards this branch does not touch (Button, Text, Marquee, charts, calendars, editors…) plus the cards above; some flip between runs (ButtonGroup light, Popover, SplitButton passed in isolation and failed in the full run). No failure shows a structural change; the set is the harness drift described above.

## Behavior changes

Collected from the component reports; none were patched silently:

- Tabs, ArcTabs, PageHeader: Base UI defaults tabs to manual activation; the strips set `activateOnFocus` on purpose so arrow keys keep selecting (the tab-strip helpers assume it). Disabled tabs stay focusable (`aria-disabled`).
- Accordion: no roving arrow-key focus between triggers (Base UI follows the APG update).
- Checkbox: `indeterminate` is its own boolean prop; `onCheckedChange` is always boolean. Checkbox and Switch roots are `<span>`s (Space toggles, Enter does not).
- Select: `Select.Value` reads labels through `items`; the closed popup stays mounted but hidden after the first open.
- Menus: items use `onClick`; checkbox/radio rows keep the menu open by Base UI default; menus open on mousedown. Menubar: with `defaultOpen` and no focus yet, the first arrow press starts from the first menu name.
- Dialogs: dismissal handlers (`onPointerDownOutside`, `onEscapeKeyDown`, `onInteractOutside`) are gone; use `onOpenChange(open, details)` with `details.reason`/`details.cancel()` or `disablePointerDismissal`. Alert dialogs never close on outside press. A dialog open since page load returns focus through Base UI on a pointer close (a ring may show); dialogs opened by a click return focus without one.
- Tooltips: no `role="tooltip"` and no `aria-describedby`; triggers need their own accessible name. Hover-card's trigger child takes the handlers through `useRender`.
- Popups: Base UI renders a wrapper `<div>` per Portal; positioning props live on the Positioner, which also carries the z-index.

## Verify by hand

1. `pnpm install` on a fresh clone, then `pnpm typecheck`, `pnpm lint`, `pnpm build`: all pass.
2. With `pnpm dev` on :3100, open `/components` and click through the overlay cards (Dialog, Drawer, BottomSheet, Popover, DropdownMenu, Select, Menubar): each opens with its spring, closes on Escape with a focus ring on the trigger, and on a click without one.
3. Install one item into a scratch app from `/r/dialog.json`: it pulls `@base-ui/react` only.
4. `pnpm visual:check`: expect the cards listed under "Left alone" to differ as described and nothing else.

0 wrappers remain on Radix (`grep -rl "@radix-ui\|from 'radix-ui'" src` → no files).
