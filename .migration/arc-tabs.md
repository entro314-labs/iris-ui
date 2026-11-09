# arc-tabs

2026-11-09, transformation engine. Migrated to `@base-ui/react/tabs`; the TabsGroup card (which hosts ArcTabsGroup) matches its baseline; tab click, arrow activation and the disabled tab probed in the browser.

## Changed

- `src/registry/components/arc-tabs/arc-tabs.tsx`: `import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'`; prop types from `TabsPrimitive.Root|List|Tab|Panel.Props` (the public `ArcTabsContent` omits `keepMounted` as it omitted `forceMount`). `Trigger` → `Tab`, `Content` → `Panel`. `handleChange` forwards `(value, eventDetails)`. Tab classes: `disabled:*` → `data-disabled:*`, `data-[state=active]:` → `data-active:`, and the flat-appearance divider rule `[[data-state=active]+&]` → `[[data-active]+&]`. The list sets `activateOnFocus` (same deliberate choice as `tabs.md`).

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/arc-tabs/arc-tabs.tsx` → clean.

## Left alone

- `src/registry/components/tab-groups/tab-groups.tsx` (`ArcTabsGroup`): already on Base UI attributes from the tabs migration.
- `design-system/components/ArcTabs/preview.html`: no Radix-only props. Its visual check differs by ~1.5% as a uniform few-pixel vertical text shift across the whole card, including the stage labels outside the tabs; the same shift shows on untouched cards (see `project.md`), so it is the pre-existing harness drift, not this change.

## Behavior changes

- Arrow keys select as they move (`activateOnFocus`); a disabled tab stays focusable with `aria-disabled` (the tab-strip walk skips it).
- `ArcTabsContent` no longer forwards a `forceMount`; Base UI's `keepMounted` is omitted on purpose, as before.

## Verify by hand

1. ArcTabs card, filled set: click "Activity": the card glides to it with its notches; the panel content rises in.
2. Press →: "Settings" is selected with a ring; the panel's top corners follow (square under the last tab).
3. Flat set: "Notes.md" is disabled: Tab skips it, the hairline dividers hide beside the hovered or selected tab.
4. TabsGroup card: collapse the arc group; the panel closes its top with a hairline when the selected tab is hidden.
