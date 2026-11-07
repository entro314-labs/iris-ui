'use client'

import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu'
import { Check, ChevronRight } from 'lucide-react'
import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'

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
  'data-highlighted:bg-hover data-[state=open]:bg-hover data-[tone=danger]:data-highlighted:bg-[color-mix(in_oklab,var(--red)_8%,var(--surface))]',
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
          <DropdownPrimitive.Separator
            key={`sep-${index}`}
            className="-mx-1 my-1 h-px bg-line-soft"
          />
        )
      case 'checkbox':
        return (
          <DropdownPrimitive.CheckboxItem
            key={entry.label}
            className={rowClass}
            style={style}
            checked={entry.checked}
            onCheckedChange={(checked) => entry.onCheckedChange(checked)}
            disabled={entry.disabled}
            onSelect={(event) => event.preventDefault()}
          >
            <Lead>
              <DropdownPrimitive.ItemIndicator>
                <Check strokeWidth={2} />
              </DropdownPrimitive.ItemIndicator>
            </Lead>
            {entry.label}
            {entry.shortcut ? <Shortcut>{entry.shortcut}</Shortcut> : null}
          </DropdownPrimitive.CheckboxItem>
        )
      case 'radio':
        return (
          <DropdownPrimitive.RadioGroup
            key={entry.label}
            aria-label={entry.label}
            value={entry.value}
            onValueChange={entry.onValueChange}
          >
            {entry.options.map((option) => (
              <DropdownPrimitive.RadioItem
                key={option.value}
                value={option.value}
                className={rowClass}
                style={style}
                disabled={option.disabled}
                onSelect={(event) => event.preventDefault()}
              >
                <Lead>
                  <DropdownPrimitive.ItemIndicator>
                    <span className="block size-1.5 rounded-full bg-current" />
                  </DropdownPrimitive.ItemIndicator>
                </Lead>
                {option.label}
              </DropdownPrimitive.RadioItem>
            ))}
          </DropdownPrimitive.RadioGroup>
        )
      case 'submenu':
        return (
          <DropdownPrimitive.Sub key={entry.label}>
            <DropdownPrimitive.SubTrigger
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
            </DropdownPrimitive.SubTrigger>
            <DropdownPrimitive.Portal>
              <DropdownPrimitive.SubContent
                className={menuPanelClass}
                sideOffset={8}
                alignOffset={-5}
                collisionPadding={12}
                loop
              >
                <Entries items={entry.items} lead={needsLead(entry.items)} />
              </DropdownPrimitive.SubContent>
            </DropdownPrimitive.Portal>
          </DropdownPrimitive.Sub>
        )
      case undefined:
      case 'item':
        return (
          <DropdownPrimitive.Item
            key={entry.label}
            className={cn(rowClass, entry.destructive && 'text-red')}
            data-tone={entry.destructive ? 'danger' : undefined}
            style={style}
            disabled={entry.disabled}
            onSelect={entry.onSelect}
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
          </DropdownPrimitive.Item>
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
  const initial = menus.findIndex((menu) => menu.label === defaultOpen)
  const [open, setOpen] = useState<number | null>(initial === -1 ? null : initial)
  const [focusIndex, setFocusIndex] = useState(Math.max(0, initial))
  const triggers = useRef<Array<HTMLButtonElement | null>>([])
  const contents = useRef<Array<HTMLDivElement | null>>([])
  // The open menu as of now, read when a closing menu decides where focus goes.
  const openRef = useRef<number | null>(null)
  useLayoutEffect(() => {
    openRef.current = open
  }, [open])

  const wrap = (index: number) => (index + menus.length) % menus.length

  const switchTo = (index: number) => {
    setFocusIndex(index)
    setOpen(index)
  }

  const onBarKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: wrap(focusIndex + 1),
      ArrowLeft: wrap(focusIndex - 1),
      Home: 0,
      End: menus.length - 1,
    }
    const next = keys[event.key]
    if (next === undefined || open !== null) return
    event.preventDefault()
    setFocusIndex(next)
    triggers.current[next]?.focus()
  }

  // ← and → inside an open menu move to the neighbouring menu, unless they open or close a submenu.
  const onMenuKeyDown = (index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    const target = event.target instanceof HTMLElement ? event.target : null
    if (target?.closest('[data-radix-menu-content]') !== event.currentTarget) return
    if (event.key === 'ArrowRight' && target.getAttribute('aria-haspopup') === 'menu') return
    event.preventDefault()
    switchTo(wrap(index + (event.key === 'ArrowRight' ? 1 : -1)))
  }

  return (
    <div
      role="menubar"
      tabIndex={-1}
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onBarKeyDown}
      className={cn(
        'inline-flex max-w-full items-center gap-0.5',
        framed && 'rounded-button bg-surface p-1 shadow-card',
        className,
      )}
    >
      {menus.map((menu, index) => (
        <Fragment key={menu.label}>
          <DropdownPrimitive.Root
            // Not modal, so the pointer can reach the other menu names while one is open.
            modal={false}
            open={open === index}
            onOpenChange={(next) => {
              if (next) {
                setFocusIndex(index)
                setOpen(index)
              } else setOpen((current) => (current === index ? null : current))
            }}
          >
            <DropdownPrimitive.Trigger
              ref={(node) => {
                triggers.current[index] = node
              }}
              role="menuitem"
              tabIndex={index === focusIndex ? 0 : -1}
              className="inline-flex h-8 flex-none cursor-pointer items-center rounded-button border-0 bg-transparent px-3 text-sm font-medium text-ink-2 transition-[background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-hover hover:text-ink data-[state=open]:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] data-[state=open]:text-ink motion-reduce:transition-none"
              onPointerEnter={() => {
                if (open !== null && open !== index) switchTo(index)
              }}
            >
              {menu.label}
            </DropdownPrimitive.Trigger>
            <DropdownPrimitive.Portal>
              <DropdownPrimitive.Content
                ref={(node) => {
                  contents.current[index] = node
                }}
                className={menuPanelClass}
                align="start"
                sideOffset={6}
                collisionPadding={12}
                loop
                onKeyDown={onMenuKeyDown(index)}
                onFocusOutside={(event) => {
                  // A key pressed just before a hand-over can still move focus inside the menu that
                  // is closing; that must not dismiss the menu that just opened.
                  const target = event.target instanceof Element ? event.target : null
                  if (!target?.closest('[data-radix-menu-content]')) return
                  event.preventDefault()
                  // Take focus back once the closing menu is gone.
                  requestAnimationFrame(() => {
                    contents.current[index]
                      ?.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')
                      ?.focus()
                  })
                }}
                onCloseAutoFocus={(event) => {
                  // A hand-over to another menu keeps focus there instead of on this trigger.
                  if (openRef.current !== null && openRef.current !== index) event.preventDefault()
                }}
              >
                <Entries items={menu.items} lead={needsLead(menu.items)} />
              </DropdownPrimitive.Content>
            </DropdownPrimitive.Portal>
          </DropdownPrimitive.Root>
        </Fragment>
      ))}
    </div>
  )
}

export default Menubar
