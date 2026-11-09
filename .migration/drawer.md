# drawer

2026-11-09, transformation engine. Migrated to `@base-ui/react/dialog` (the drawer is a Radix Dialog, not vaul; no vaul import existed); the Drawer card matches its light baseline (the dark diff is the page text behind the panel, pre-existing drift); Escape, click open, click close, mid-exit state and the slide-out probed in the browser.

## Changed

- `src/registry/components/drawer/drawer.tsx`: `import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'`. `Drawer` takes `DrawerProps` (`Root.Props` with `onOpenChange(open, details?)`, `details` absent after a drag dismissal); the `openedAt` ref and the `onInteractOutside` guard are gone (Base UI ignores trigger presses when deciding an outside press, so a press that reopens a closing drawer no longer needs defending), and `DrawerContentProps` extends `Popup.Props` without `onInteractOutside`. `Overlay` → `Backdrop`, `Content` → `Popup`; the Motion branch uses `Portal keepMounted` with `render={<motion.div …/>}` and `hidden={false}` on both layers, because the flick exit springs on transform with the shadow fading late, which Base UI may not see as an animation; the kept-mounted portal and the override keep the layers visible until `AnimatePresence` removes them. Bare-root branch keyframes moved to `data-open:`/`data-closed:`. `Close asChild` → `render={<Button …/>}`. New: `usePointerFocus(undefined, panelRef)` supplies `initialFocus`/`finalFocus` (a pointer open focuses the panel itself, as the Dialog does; see the flagged return-focus issue below). The "Radix writes pointer-events inline" comment is gone; `data-closed:pointer-events-none!` stays so a click reaches the trigger during the exit.
- `src/site/sidebar.tsx:118`: `<DrawerTrigger asChild><Button/></DrawerTrigger>` → `render={<Button variant="quiet" size="sm" />}`.
- `design-system/components/Drawer/preview.html`: `DrawerTrigger`/`DrawerClose` `asChild: true` → `render: h(A.Button, …)`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/drawer/drawer.tsx src/site/sidebar.tsx` → clean.

## Left alone

- `src/styles/animations.css` drawer keyframes (`drawer-in/out`, `drawer-overlay-*`, `drawer-fade-*`): still used by the bare-root branch.
- Drag-to-dismiss (header pan) was not probed in the browser; its code is unchanged and only reads the Motion value.

## Behavior changes

- FLAGGED for the coordinator (shared helper): after a pointer close, `usePointerFocus.finalFocus` focuses the trigger inside Base UI's layout-effect cleanup, and React's commit then restores focus to the element that had it (the Close button), which is removed with the panel, so focus ends on `<body>`. A focus log shows the sequence: `finalFocus` → trigger, then `flushMutationEffects` → Close button. Base UI's own return focus avoids this by focusing in a `queueMicrotask`; wrapping the `focus()` call in `finalFocus` the same way fixes it. Escape returns focus with a ring correctly.
- A contained drawer (`container` set) renders inside that element's portal as before; Base UI adds a transparent internal backdrop for modal dialogs, which sits inside the container too.

## Verify by hand

1. Drawer card: press Escape: the panel slides to its edge in ~250ms with the shadow fading late; the scrim fades.
2. Click "Edit token": the panel springs in from the right; it holds focus itself (no ring on the close button); Tab reaches "Name".
3. Drag the header toward the edge past a third of the panel, or flick it: it leaves with the flick's speed; a short drag springs back.
4. Press Escape and click the trigger again while the panel is still moving: it comes back from where it is.
