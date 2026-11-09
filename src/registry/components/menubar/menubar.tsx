'use client'

import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { Menubar as MenubarPrimitive } from '@base-ui/react/menubar'
import { Check, ChevronRight } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { menuItemClass, menuPanelClass } from '@/registry/components/dropdown-menu/dropdown-menu'

export interface MenubarAction {
  type?: 'item'
  label: string
  onSelect?: () => void
  icon?: ReactNode
  /** A key hint shown at the end of the row, such as "⌘S". It does not bind the key. */
  shortcut?: string
  disabled?: boolean
  destructive?: boolean
}

export interface MenubarCheckbox {
  type: 'checkbox'
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  shortcut?: string
  disabled?: boolean
}

export interface MenubarRadio {
  type: 'radio'
  /** Names the group for screen readers. */
  label: string
  value: string
  onValueChange: (value: string) => void
  options: Array<{ value: string; label: string; disabled?: boolean }>
}

export interface MenubarSubmenu {
  type: 'submenu'
  label: string
  icon?: ReactNode
  items: MenubarEntry[]
  disabled?: boolean
}

export interface MenubarSeparator {
  type: 'separator'
}

export type MenubarEntry =
  | MenubarAction
  | MenubarCheckbox
  | MenubarRadio
  | MenubarSubmenu
  | MenubarSeparator

export interface MenubarMenu {
  label: string
  items: MenubarEntry[]
}

export interface MenubarProps {
  menus: MenubarMenu[]
  /** Names the bar for screen readers, such as "Document". */
  label?: string
  /** Sets the bar on a raised pill, like a framed Toolbar. */
  framed?: boolean
  /** The label of a menu to show open on first render. */
  defaultOpen?: string
  className?: string
}

const rowClass = cn(
  menuItemClass,
  'data-highlighted:bg-hover data-popup-open:bg-hover data-[tone=danger]:data-highlighted:bg-[color-mix(in_oklab,var(--red)_8%,var(--surface))]',
)

function Shortcut({ children }: { children: string }) {
  return (
    <span className="ml-auto pl-6 text-xs tracking-wide text-ink-2 tabular-nums" aria-hidden="true">
      {children}
    </span>
  )
}

/** A leading slot the same width on every row, so labels line up with or without an icon. */
function Lead({ children }: { children?: ReactNode }) {
  return (
    <span
      className="inline-flex w-[17px] flex-none justify-center text-ink-2 [&_svg]:size-4"
      aria-hidden="true"
    >
      {children}
    </span>
  )
}

function Entries({ items, lead }: { items: MenubarEntry[]; lead: boolean }) {
  return items.map((entry, index) => {
    const style: CSSProperties & { '--i': number } = { '--i': index }
    switch (entry.type) {
      case 'separator':
        // Separators have no identity of their own; their position is it.
        // oxlint-disable-next-line react/no-array-index-key
        return (
          <MenuPrimitive.Separator key={`sep-${index}`} className="-mx-1 my-1 h-px bg-line-soft" />
        )
      case 'checkbox':
        return (
          <MenuPrimitive.CheckboxItem
            key={entry.label}
            className={rowClass}
            style={style}
            checked={entry.checked}
            onCheckedChange={(checked) => entry.onCheckedChange(checked)}
            disabled={entry.disabled}
          >
            <Lead>
              <MenuPrimitive.CheckboxItemIndicator>
                <Check strokeWidth={2} />
              </MenuPrimitive.CheckboxItemIndicator>
            </Lead>
            {entry.label}
            {entry.shortcut ? <Shortcut>{entry.shortcut}</Shortcut> : null}
          </MenuPrimitive.CheckboxItem>
        )
      case 'radio':
        return (
          <MenuPrimitive.RadioGroup
            key={entry.label}
            aria-label={entry.label}
            value={entry.value}
            onValueChange={(value: string) => entry.onValueChange(value)}
          >
            {entry.options.map((option) => (
              <MenuPrimitive.RadioItem
                key={option.value}
                value={option.value}
                className={rowClass}
                style={style}
                disabled={option.disabled}
              >
                <Lead>
                  <MenuPrimitive.RadioItemIndicator>
                    <span className="block size-1.5 rounded-full bg-current" />
                  </MenuPrimitive.RadioItemIndicator>
                </Lead>
                {option.label}
              </MenuPrimitive.RadioItem>
            ))}
          </MenuPrimitive.RadioGroup>
        )
      case 'submenu':
        return (
          <MenuPrimitive.SubmenuRoot key={entry.label}>
            <MenuPrimitive.SubmenuTrigger
              className={rowClass}
              style={style}
              disabled={entry.disabled}
            >
              {lead ? <Lead>{entry.icon}</Lead> : null}
              {entry.label}
              <ChevronRight
                className="ml-auto flex-none text-ink-2"
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </MenuPrimitive.SubmenuTrigger>
            <MenuPrimitive.Portal>
              <MenuPrimitive.Positioner
                className="isolate z-60 outline-none"
                align="start"
                sideOffset={8}
                alignOffset={-5}
                collisionPadding={12}
              >
                <MenuPrimitive.Popup className={menuPanelClass}>
                  <Entries items={entry.items} lead={needsLead(entry.items)} />
                </MenuPrimitive.Popup>
              </MenuPrimitive.Positioner>
            </MenuPrimitive.Portal>
          </MenuPrimitive.SubmenuRoot>
        )
      case undefined:
      case 'item':
        return (
          <MenuPrimitive.Item
            key={entry.label}
            className={cn(rowClass, entry.destructive && 'text-red')}
            data-tone={entry.destructive ? 'danger' : undefined}
            style={style}
            disabled={entry.disabled}
            onClick={entry.onSelect}
          >
            {lead ? (
              <Lead>
                {entry.icon ? (
                  <span className={cn('inline-flex', entry.destructive && 'text-red')}>
                    {entry.icon}
                  </span>
                ) : null}
              </Lead>
            ) : null}
            {entry.label}
            {entry.shortcut ? <Shortcut>{entry.shortcut}</Shortcut> : null}
          </MenuPrimitive.Item>
        )
    }
  })
}

/** Rows keep a leading slot when any row in the same menu has an icon, a check or a radio dot. */
function needsLead(items: MenubarEntry[]) {
  return items.some(
    (entry) =>
      entry.type === 'checkbox' ||
      entry.type === 'radio' ||
      ((entry.type === undefined || entry.type === 'item' || entry.type === 'submenu') &&
        entry.icon !== undefined),
  )
}

/**
 * A row of menus, as at the top of a document or an editor. Arrow keys move between the menu names;
 * once one menu is open, pointing at another name or pressing ← and → switches to it. Menus hold
 * actions with key hints, checkboxes, radio groups and submenus.
 */
export function Menubar({ menus, label, framed = false, defaultOpen, className }: MenubarProps) {
  return (
    <MenubarPrimitive
      // Not modal, so the pointer can reach the other menu names while one is open.
      modal={false}
      aria-label={label}
      className={cn(
        'inline-flex max-w-full items-center gap-0.5',
        framed && 'rounded-button bg-surface p-1 shadow-card',
        className,
      )}
    >
      {menus.map((menu) => (
        <MenuPrimitive.Root key={menu.label} defaultOpen={menu.label === defaultOpen}>
          <MenuPrimitive.Trigger className="inline-flex h-8 flex-none cursor-pointer items-center rounded-button border-0 bg-transparent px-3 text-sm font-medium text-ink-2 transition-[background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-hover hover:text-ink data-popup-open:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] data-popup-open:text-ink motion-reduce:transition-none">
            {menu.label}
          </MenuPrimitive.Trigger>
          <MenuPrimitive.Portal>
            <MenuPrimitive.Positioner
              className="isolate z-60 outline-none"
              align="start"
              sideOffset={6}
              collisionPadding={12}
            >
              <MenuPrimitive.Popup className={menuPanelClass}>
                <Entries items={menu.items} lead={needsLead(menu.items)} />
              </MenuPrimitive.Popup>
            </MenuPrimitive.Positioner>
          </MenuPrimitive.Portal>
        </MenuPrimitive.Root>
      ))}
    </MenubarPrimitive>
  )
}

export default Menubar
