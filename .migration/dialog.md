# dialog

2026-11-09, transformation engine. Migrated to `@base-ui/react/dialog`; Dialog and ShortcutSheet cards match their visual baselines; close, reopen mid-exit, focus placement and outside press probed in the browser.

## Changed

- `src/registry/components/dialog/dialog.tsx`: `import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'`. `Overlay` → `Backdrop`, `Content` → `Popup` (centered modal, no Positioner). `Dialog` forwards Base UI's `onOpenChange(open, eventDetails)`. The Motion branch follows the Base UI handbook: `AnimatePresence > Portal keepMounted > Backdrop render={<motion.div/>}` + `Popup render={<motion.div ref/>}` (`asChild`/`forceMount` gone; Base UI detects the Motion opacity exit and keeps the layers until it ends). The bare-root branch (no `Dialog` wrapper above) keeps its CSS keyframes on `data-open:`/`data-closed:` instead of `data-[state=…]`. `DialogPrimitive.Close asChild` → `render={<Button …/>}`. Focus: `{...pointerFocus.content}` → explicit `initialFocus`/`finalFocus` with the popup ref, so a click open focuses the panel itself and a click close returns focus to the trigger without a ring. The `pressOutside` guard (a Radix quirk: a press on the trigger during the exit reopened and then re-closed the dialog) is removed with its `onPointerDownOutside` prop; Base UI ignores trigger presses in its outside-press logic, and the mid-exit reopen was probed to work.
- `design-system/components/Dialog/preview.html`: `DialogTrigger`/`DialogClose` `asChild: true` → `render: h(A.Button, …)`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/dialog/dialog.tsx` → clean.

## Left alone

- `src/styles/animations.css` dialog keyframes: still used by the bare-root branch.
- `src/registry/blocks/shortcut-sheet/shortcut-sheet.tsx`: consumes `Dialog`/`DialogContent` only; no change.
- `alert-dialog`, `drawer`, `bottom-sheet`, `card`, `spotlight-tour`: own Radix dialog imports; separate reports.

## Behavior changes

- `DialogContentProps` no longer has `onPointerDownOutside`/`onEscapeKeyDown`; dismissal is observed through the root's `onOpenChange(open, eventDetails)` (`eventDetails.reason`, `eventDetails.cancel()`), or disabled with `disablePointerDismissal` on the root.
- Base UI renders a wrapper `<div>` for the Portal and adds `data-nested`/`data-nested-dialog-open` hooks on nested dialogs; unstyled.
- The Backdrop also blocks pointer events while open (Base UI renders an internal backdrop for modal dialogs); clicks outside still dismiss.

## Verify by hand

1. Dialog card: press Escape on the open dialog: it drops 4px and fades while the scrim fades; the "Delete project" trigger regains focus with a ring.
2. Click the trigger: the panel rises 8px on a spring; the panel itself holds focus (no ring on the close button); Tab reaches the input.
3. Press Escape and click the trigger again within ~100ms: the dialog reverses back in from where it was.
4. Click the scrim: the dialog closes and the trigger has focus without a ring. Type "blog" in the field and the Delete button enables.
