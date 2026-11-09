# accordion

2026-11-09, transformation engine. Migrated to `@base-ui/react/accordion`; the Accordion card matches its visual baseline and open/close/switch was probed in the browser.

## Changed

- `src/registry/components/accordion/accordion.tsx`: `import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion'`. One `Root` for both modes: `multiple={multiple}` with `value` always an array of indices-as-strings and `onValueChange` receiving an array (the Radix single/multiple root split and its `collapsible` flag are gone; Base UI single mode is always collapsible, which matches the old `collapsible`). `Content forceMount asChild` → `Panel keepMounted hidden={false} render={<motion.div …/>}`: the panel stays mounted so Motion owns the height, and the explicit `hidden={false}` keeps Base UI from hiding the closed panel itself (the closed variant collapses it and sets `visibility: hidden`, as before). Trigger classes: `disabled:*` → `data-disabled:*`; chevron `group-data-[state=open]/trigger:` → `group-data-panel-open/trigger:`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/accordion/accordion.tsx` → clean.

## Left alone

- `src/lib/collapse-motion.ts` (shared with `disclosure`): unchanged, both users still drive it with `open`/`closed` variants.
- `design-system/components/Accordion/preview.html`: uses the wrapper's own `items`/`defaultOpen`/`multiple` API; nothing Radix-specific.

## Behavior changes

- Base UI Accordion has no roving arrow-key focus between triggers (removed per the APG update); Radix moved focus with Up/Down. Tab/Shift+Tab still move between triggers. Flagged, not patched.
- A disabled item's trigger renders with the native `disabled` attribute plus `data-disabled`, as before.

## Verify by hand

1. Accordion card, left set (multiple): click "How do coding agents make changes?": it collapses on a spring with the answer blurring up; click it again mid-collapse: it reopens from where it is.
2. Right set (single): open "Is the local app free?", then "What does the lifetime license include?": the first closes as the second opens; click the open one: it closes and none stay open.
3. "Can I print a document?" (disabled) is skipped by Tab and does not respond to clicks.
4. Closed answers are not read by a screen reader and are not reachable by Tab.
