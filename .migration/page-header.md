# page-header

2026-11-09, transformation engine. Migrated its overflow menu to `@base-ui/react/menu` and its section tabs to `@base-ui/react/tabs`; the PageHeader card matches its visual baseline; tab click, arrow travel, menu open and pick probed in the browser.

## Changed

- `src/registry/blocks/page-header/page-header.tsx`: overflow menu: `Trigger asChild` → `Trigger ref={trigger} render={<Button …/>}`; `Content` → `Portal > Positioner (isolate z-60, align end, sideOffset 6, collisionPadding 12) > Popup`; `loop` dropped; `onCloseAutoFocus` → `finalFocus={pointerFocus.content.finalFocus}` with the trigger as opener (`usePointerFocus(trigger)`, since Base UI's menu popup has no `initialFocus` hook to record the opener); `Item onSelect` → `onClick`; popup classes `--radix-dropdown-menu-content-transform-origin` → `--transform-origin`, `data-[state=open]:starting:*` → `data-starting-style:*`, `data-[state=closed]:*` → `data-ending-style:*` + `data-closed:pointer-events-none`, `animate-page-header-menu-exit` dropped. Tabs: `Root asChild` + `<section>` → `Root render={<section/>}` carrying the section's class and aria props; `List asChild` + `motion.div` → `List render={<motion.div ref layoutScroll/>}` with `activateOnFocus` (same deliberate choice as `tabs.md`); `Trigger` → `Tab` with `data-[state=active]:` → `data-active:` and `group-data-[state=active]/tab:` → `group-data-active/tab:`; `Content forceMount asChild` → `Panel keepMounted hidden={false} render={<motion.div …/>}` so the leaving panel stays visible under `AnimatePresence`. DOM queries: `[role="tab"][data-state="active"]` → `[role="tab"][data-active]`; `[role="tabpanel"][data-state="active"]` → `[role="tabpanel"]:not([data-hidden])`. The list rows' own `data-state={item.state}` is the component's attribute and stays.
- `src/styles/animations.css`: removed the no-op `page-header-menu-exit` keyframe and its token.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/blocks/page-header/page-header.tsx` → clean.

## Left alone

- `design-system/components/PageHeader/preview.html`: no Radix-only props.
- The Button, AvatarGroup, Badge, Progress and AnimatedCounter it composes.

## Behavior changes

- Arrow keys on the section tabs keep selecting as they move (`activateOnFocus`), as with Radix; flagged in `tabs.md`.
- Base UI focuses the overflow menu popup itself on a click open and the first item on a keyboard open; a click on an action returns focus to the "More actions" button without a ring, Escape with one.

## Verify by hand

1. PageHeader card: click "Tasks": the panel slides in from the right and the accent indicator glides under the tab; press →: "Updates" is selected.
2. Scroll the body: the header condenses; the chosen tab stays in view on a narrow frame.
3. Click "More actions": the menu grows from the button; hover rows: the highlight glides; click "Copy link": the menu closes and the button has focus without a ring.
4. Open the menu with Enter and press Escape: focus returns to the button with a ring.
