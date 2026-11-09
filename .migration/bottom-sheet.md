# bottom-sheet

2026-11-09, transformation engine. Migrated to `@base-ui/react/dialog`; open, reduced motion, Escape exit, unmount and click reopen probed in the browser. Visual check differs from the baseline, see Behavior changes.

## Changed

- `src/registry/components/bottom-sheet/bottom-sheet.tsx`: `import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'`. `Trigger asChild` → `render={trigger}` when the `trigger` prop is an element; `Portal forceMount` → `keepMounted`. In `Sheet`: `Overlay` → `Backdrop render={<motion.div style={{ opacity: backdrop }}/>}` and `Content` → `Popup render={<motion.div ref={sheetRef} style={style}/>}`, both with `hidden={false}`: the sheet's position and the dim are Motion values driven by hand (not animations Base UI can detect), so the layers keep themselves visible while the presence animation moves the sheet out and the kept-mounted portal holds them until `usePresence` releases. `onOpenAutoFocus` → `initialFocus={sheetRef}` (the sheet itself takes focus). The `onPointerDownOutside` guard and its `presenceChange` ref are gone: Base UI ignores trigger presses in its outside-press logic. `data-[state=closed]:pointer-events-none!` → `data-closed:pointer-events-none!`; the `aria-describedby: undefined` override is gone (Base UI links only a rendered Description). `Close asChild` → `render={<Button …/>}`.
- `design-system/components/BottomSheet/preview.html`: `BottomSheetClose` `asChild: true` → `render: h(A.Button, …)`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/bottom-sheet/bottom-sheet.tsx` → clean.

## Left alone

- Drag mechanics (pointer and touch handlers, detents, velocity) are untouched; only the layer wrappers changed. Drag was not probed in the browser.

## Behavior changes

- FLAGGED: the visual check fails (64% light, 0.4% dark) because the scrim is now dimmed to 0.78 at the open detent while the baseline shows no dim at all under reduced motion. The backdrop formula (`LOW_DIM` at the lowest detent) yields 0.78 in both the Motion and reduced-motion paths now (probed: backdrop opacity 0.78 in both), so the new render follows the code's intent; the baseline looks like a Radix-era quirk where the dim stayed at 0 in the reduced-motion snapshot. Could not verify the Radix render without git operations; worth a look at main in a worktree before re-baselining.
- Base UI's modal dialog adds a transparent internal backdrop under the sheet; outside presses still dismiss through the scrim.
- After an Escape close focus returns to the trigger with a ring (probed); pointer closes use Base UI's default return focus (no `finalFocus` was set before either).

## Verify by hand

1. BottomSheet card: the sheet rests at 60% with the scrim at ~0.78; drag the header up: the scrim deepens and the sheet rests at 92%; drag down past the lowest detent: it closes with the flick.
2. Press Escape: the sheet slides below the fold with the dim following it, then unmounts; click "View backups" mid-exit: it comes back from where it is.
3. With focus on the sheet, Down opens it fully, then scrolls the list; Up/Home/End on the grabber move between detents with an announcement.
4. Tab from the sheet: focus stays inside; the close button closes it.
