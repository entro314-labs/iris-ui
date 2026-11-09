# popover

2026-11-09, transformation engine (hand-rolled Radix composition, no shadcn style). Migrated to `@base-ui/react/popover`; look and position match the visual baseline.

## Changed

- `src/registry/components/popover/popover.tsx`: `PopoverContent` wires `usePointerFocus` into the Popup's `initialFocus`/`finalFocus` (see `select.md` for the helper). Namespace import became `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `PopoverContent` now renders `Portal > Positioner > Popup`: `align` (default `start`), `alignOffset`, `side`, `sideOffset` (default 6) and `collisionPadding` (default 10) are destructured and forwarded to the Positioner, which also carries the `z-80` and `isolate` (the Positioner is the positioned element). Class rewrites on the Popup: `origin-(--radix-popover-content-transform-origin)` → `origin-(--transform-origin)`; `starting:data-[state=open]:*` → `data-starting-style:*`; `data-[state=closed]:*` → `data-ending-style:*` (plus `data-closed:pointer-events-none`); `data-[state=closed]:animate-popover-exit` dropped (Base UI keeps the popup mounted until the exit transition ends). Prop types moved from `ComponentPropsWithoutRef<typeof Part>` to `PopoverPrimitive.Part.Props`.
- `src/registry/components/compatibility-score/compatibility-score.tsx:223`: `<PopoverTrigger asChild><Button/></PopoverTrigger>` → `<PopoverTrigger render={<Button … />}>children</PopoverTrigger>`.
- `design-system/components/Popover/preview.html`: the demo's `asChild: true` on `PopoverTrigger` and `PopoverClose` → `render: h(A.Button, …)`.
- `src/styles/animations.css`: removed the no-op `popover-exit` keyframe and its `--animate-popover-exit` token (only the Radix unmount needed it).

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/popover/popover.tsx src/registry/components/compatibility-score/compatibility-score.tsx` → clean.

## Left alone

- `src/registry/components/hover-card/hover-card.tsx`, `reactions`, `cascader`, `model-picker`, `table-of-contents`, `notification-center`: they import the Radix popover primitive directly, not this wrapper; each has its own migration report.

## Behavior changes

- Base UI's `collisionPadding` applies to the Positioner; the Radix default of 0 was already overridden to 10 here, unchanged.
- Base UI renders a `<div>` for the Portal; `PopoverContent`'s `ref` still points at the popup box.
- Focus placement is unchanged: on a pointer open the popup itself takes focus (`usePointerFocus` `initialFocus`), on a keyboard open its first control; a pointer close returns focus to the trigger without a ring, a keyboard close with one (`finalFocus`). Probed in the browser.

## Verify by hand

1. Open the Popover card, click "Share page": the panel rises 5px toward the trigger on a spring; click outside while it is still rising and it reverses from where it is.
2. Press Escape: the panel fades in ~120ms and the trigger regains focus with a ring; close with a click outside and the trigger shows no ring.
3. Tab inside the open panel: focus stays inside while open and returns to the trigger on close.
4. Resize so the panel would overflow the right edge: it shifts to stay 10px from the edge (`align="end"` in CompatibilityScore).
