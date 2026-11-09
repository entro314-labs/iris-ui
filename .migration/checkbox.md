# checkbox

2026-11-09, transformation engine. Migrated to `@base-ui/react/checkbox`; Checkbox, CheckboxGroup, PropertyPanel and SignupForm cards match their visual baselines.

## Changed

- `src/registry/components/checkbox/checkbox.tsx`: `import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'`; `CheckboxProps extends CheckboxPrimitive.Root.Props`. The Radix `CheckedState` (`boolean | 'indeterminate'`) is gone: `checked` is a boolean and `indeterminate` is its own prop, which drives the dash-vs-check morph (`on = checked || indeterminate`). `onCheckedChange` forwards Base UI's `(checked, eventDetails)`. The root renders a `<span role="checkbox">` with a hidden `<input>` beside it, so the ref is `HTMLSpanElement`, the button resets (`border-0 bg-transparent p-0`) are gone, and the element-state variants became data-attribute variants: `disabled:*` → `data-disabled:*`, `group-enabled/checkbox:` → `group-not-data-disabled/checkbox:`, `group-data-[state=checked|unchecked|indeterminate]/checkbox:` → `group-data-checked|unchecked|indeterminate/checkbox:`. The hover border now also excludes the indeterminate state, which Radix's `unchecked` token excluded implicitly. The `id` lands on the hidden input, which keeps `<label htmlFor>` working.
- `src/registry/components/checkbox-group/checkbox-group.tsx:76`: the select-all parent passes `checked={parent} indeterminate={partial}` instead of `'indeterminate'`; the option toggles pass the boolean straight through.
- `src/registry/components/records-table/records-table.tsx:1055`: header checkbox uses `checked={allSelected} indeterminate={partiallySelected}`.
- `src/registry/blocks/signup-form/signup-form.tsx:473`, `src/registry/components/property-panel/property-panel.tsx:228`: `(checked) => set(checked === true)` → `set` (the value is already boolean).
- `design-system/components/Checkbox/preview.html`: the mixed-state demo row holds `{ checked, indeterminate }` state and clears `indeterminate` on the first change.

Leftover scan: `grep -n "radix-ui\|@radix-ui"` on the files above → clean.

## Left alone

- `src/registry/components/records-table/records-table.tsx`: only the call site above changed. Its visual check differs by 5px of page height, as do the untouched `Badge` and `Avatar` cards (pre-existing baseline drift in the badge metrics), not from this change.

## Behavior changes

- The root is a `<span>` instead of a `<button>`: Space still toggles, Enter does not (native buttons also submit on Enter; the hidden input keeps form submission). A `type="button"` prop is no longer meaningful.
- Clicking an indeterminate checkbox now reports `onCheckedChange(true)` (Base UI toggles `checked`), where Radix reported the next boolean too; the consumer owns clearing `indeterminate`, as records-table and checkbox-group do from their own state.

## Verify by hand

1. Checkbox card: click the first box; the fill scales in on a spring and the check draws. Hold the pointer down: the square shrinks to .95 and the label does not move.
2. Third row (mixed): the dash shows at rest; click it: it morphs into a check and the row reads checked.
3. Click a label: its box toggles. Tab to a box and press Space: it toggles with a focus ring; the disabled row is skipped.
4. CheckboxGroup card: select-all shows the dash with a partial selection, a check when all open options are checked, and clears everything on the next click.
