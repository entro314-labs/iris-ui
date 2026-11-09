# alert-dialog

2026-11-09, transformation engine. Migrated to `@base-ui/react/alert-dialog`; the AlertDialog card matches its visual baseline; initial focus on Cancel, outside press, Escape and a click on Cancel probed in the browser.

## Changed

- `src/registry/components/alert-dialog/alert-dialog.tsx`: `import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog'` (its Portal/Backdrop/Popup/Title/Description are the dialog parts with `role="alertdialog"` set by Base UI, so the hand-set `role` is gone). `Overlay` → `Backdrop`, `Content` → `Popup`, both `render={<motion.div …/>}` with the classes on the part; `Portal forceMount` → `keepMounted` (the Motion exit animates opacity, which Base UI waits for). The Radix dismiss guards (`onPointerDownOutside`/`onInteractOutside` prevent, `onEscapeKeyDown` while busy) became the root's `onOpenChange(open, details)`: Base UI's alert dialog never closes on an outside press, and a busy confirm calls `details.cancel()` on Escape. `onOpenAutoFocus` → `initialFocus={cancelRef}` (Base UI focuses it outside the press, so a click open shows no ring); `onCloseAutoFocus` → `finalFocus={pointerFocus.content.finalFocus}` with the trigger as opener. `Trigger asChild` → `render={trigger}` when the `trigger` prop is an element, children otherwise. The `aria-describedby: undefined` override is gone: Base UI only links a Description that is rendered.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/alert-dialog/alert-dialog.tsx` → clean.

## Left alone

- `src/registry/components/api-key-field/api-key-field.tsx`: consumes `AlertDialog` through its `trigger`/`onConfirm` props; no call-site change. Its visual check differs by 1px of page height in its small text lines (the pre-existing badge/text drift noted in `checkbox.md`), not around the Revoke trigger.
- `design-system/components/AlertDialog/preview.html`: uses the wrapper's own props; nothing Radix-specific.

## Behavior changes

- A click on the scrim leaves the dialog open (as before) but moves DOM focus to the body until the next Tab, where Radix's focus scope kept it on Cancel. Flagged, not patched.
- Base UI's return focus after a pointer close runs through `usePointerFocus.finalFocus` (no ring); Escape returns focus with a ring. Probed: Cancel click → trigger without ring; Escape → trigger with ring.

## Verify by hand

1. AlertDialog card: the dialog is open with Cancel focused (no ring after a click open). Click the scrim: nothing closes.
2. Press Escape: the dialog drops 4px and fades; the trigger regains focus with a ring.
3. Open again and click Cancel: it closes and the trigger has focus without a ring.
4. Danger demo: type the phrase, Enter confirms; a rejected `onConfirm` shows its message and keeps the dialog open with the button busy, during which Escape does nothing.
