'use client'

import { Menu, PanelLeft } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Drawer, DrawerContent, DrawerTrigger } from '@/registry/components/drawer/drawer'
import GlideMenu from '@/registry/components/glide-menu/glide-menu'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

/** One row of the navigation: a destination (`href`) or an action (`onSelect`). */
export interface AppShellNavItem {
  key: string
  label: string
  /** A destination, rendered with the provided link (`IrisProvider`). */
  href?: string
  /** An action; with `href` it also runs when the link is pressed. */
  onSelect?: () => void
  /**
   * An 18px glyph. It is all that shows of the row on the rail; without one the rail shows the
   * label's first letter.
   */
  icon?: ReactNode
  /** A count or a small `Badge` at the row's end. Hidden on the rail. */
  badge?: ReactNode
  disabled?: boolean
}

/** A run of rows, with an optional label above it. */
export interface AppShellNavGroup {
  key: string
  label?: string
  items: AppShellNavItem[]
}

/** Every word the shell draws or announces. */
export interface AppShellLabels {
  /** Names the navigation, and titles the drawer below 1024px. */
  navigation: string
  collapse: string
  expand: string
  openMenu: string
  closeMenu: string
  skipToContent: string
}

export const defaultAppShellLabels: AppShellLabels = {
  navigation: 'Navigation',
  collapse: 'Collapse sidebar',
  expand: 'Expand sidebar',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  skipToContent: 'Skip to content',
}

export interface AppShellProps {
  /** Top of the sidebar: mark and wordmark. Also shown in the compact bar below 1024px. */
  brand?: ReactNode
  /**
   * What stays of the brand on the collapsed rail (the mark alone). Without it the rail clips
   * `brand`.
   */
  brandMark?: ReactNode
  /**
   * Under the brand: a workspace or project switcher. Hidden on the rail; at the top of the drawer
   * below 1024px.
   */
  switcher?: ReactNode
  nav: AppShellNavGroup[]
  /** The key of the item for the current page (`aria-current="page"`). */
  activeKey?: string
  /**
   * Bottom of the sidebar: usually a `UserMenu`. On the rail only its avatar fits. Also at the end
   * of the compact bar.
   */
  footer?: ReactNode
  /** An optional bar above the content: breadcrumb, search trigger, actions. */
  topbar?: ReactNode
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** The page. It scrolls; the sidebar and the bars do not. */
  children: ReactNode
  labels?: Partial<AppShellLabels>
  className?: string
}

/* The sidebar is one persistent 232px tree clipped by a 56px rail, as SidebarNav does; every rail glyph stays centred at
 * x=28 in both states. Collapsing (data-collapsed on the sidebar, read through group/app-shell) narrows rows to 36px
 * and fades the copy out with a small leftward shift. Reduced motion collapses both to their end state (theme.css). */
const COPY =
  'translate-x-0 opacity-100 transition-[opacity,translate] duration-fast ease-standard group-data-collapsed/app-shell:pointer-events-none group-data-collapsed/app-shell:-translate-x-2 group-data-collapsed/app-shell:opacity-0'
/** Shows only on the rail. */
const RAIL_ONLY =
  'pointer-events-none opacity-0 transition-opacity duration-fast ease-standard group-data-collapsed/app-shell:pointer-events-auto group-data-collapsed/app-shell:opacity-100'
const ROW =
  'relative z-10 flex h-8 items-center rounded-control px-2 text-left no-underline transition-[width,background-color,color,scale] not-disabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:text-ink-3'
const SIDEBAR_ROW =
  'mx-2.5 w-[212px] duration-standard ease-enter group-data-collapsed/app-shell:w-9'
const DRAWER_ROW = 'h-9 w-full duration-fast ease-standard'

function NavRow({
  item,
  active,
  rail,
  collapsed,
  onNavigate,
}: {
  item: AppShellNavItem
  active: boolean
  rail: boolean
  collapsed: boolean
  onNavigate?: () => void
}) {
  const className = cn(
    ROW,
    rail ? SIDEBAR_ROW : DRAWER_ROW,
    active
      ? 'bg-hover-2 text-ink group-hover/glide:bg-transparent'
      : 'text-ink-2 not-disabled:hover:text-ink',
  )
  const select = () => {
    item.onSelect?.()
    onNavigate?.()
  }
  const content = (
    <>
      {(item.icon || rail) && (
        <span className="flex size-5 shrink-0 items-center justify-center" aria-hidden="true">
          {item.icon ?? (
            <span className={cn('text-label leading-none font-medium', RAIL_ONLY)}>
              {item.label.slice(0, 1)}
            </span>
          )}
        </span>
      )}
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-sm leading-normal font-medium',
          (item.icon || rail) && 'ml-2',
          rail && COPY,
        )}
      >
        {item.label}
      </span>
      {item.badge != null && (
        <span
          className={cn(
            'ml-2 flex shrink-0 items-center text-xs leading-normal font-medium text-ink-2 tabular-nums',
            rail && COPY,
          )}
        >
          {item.badge}
        </span>
      )}
    </>
  )
  const row =
    item.href && !item.disabled ? (
      <ProvidedLink
        data-row
        href={item.href}
        aria-current={active ? 'page' : undefined}
        onClick={select}
        className={className}
      >
        {content}
      </ProvidedLink>
    ) : (
      <button
        data-row={item.disabled ? undefined : true}
        type="button"
        disabled={item.disabled}
        aria-current={active ? 'page' : undefined}
        onClick={select}
        className={className}
      >
        {content}
      </button>
    )
  // Always wrapped, so the row keeps its element (and its transitions) when the rail opens and closes.
  return rail ? (
    <Tooltip content={item.label} side="right" disabled={!collapsed}>
      {row}
    </Tooltip>
  ) : (
    row
  )
}

function NavGroups({
  nav,
  activeKey,
  rail,
  collapsed,
  onNavigate,
}: {
  nav: AppShellNavGroup[]
  activeKey?: string
  rail: boolean
  collapsed: boolean
  onNavigate?: () => void
}) {
  const id = useId()
  return nav.map((group) => {
    const labelId = `${id}-${group.key}`
    return (
      <div
        key={group.key}
        role={group.label ? 'group' : undefined}
        aria-labelledby={group.label ? labelId : undefined}
        className="mt-4 first:mt-0"
      >
        {group.label && (
          <div
            id={labelId}
            className={cn(
              'flex h-7 items-center truncate text-caption leading-body font-medium tracking-wide text-ink-2',
              rail ? cn('mx-2.5 px-2', COPY) : 'px-2',
            )}
          >
            {group.label}
          </div>
        )}
        <GlideMenu
          rowSelector="[data-row]"
          highlightClassName={cn(
            'rounded-control bg-hover-2',
            rail
              ? 'right-2.5 left-2.5 group-data-collapsed/app-shell:right-auto group-data-collapsed/app-shell:w-9'
              : 'inset-x-0',
          )}
          className="group/glide"
        >
          <ul className="m-0 flex list-none flex-col gap-px p-0">
            {group.items.map((item) => (
              <li key={item.key}>
                <NavRow
                  item={item}
                  active={item.key === activeKey}
                  rail={rail}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </GlideMenu>
      </div>
    )
  })
}

/**
 * The frame of an application: a sidebar of navigation beside the page, which collapses to an icon
 * rail, and below 1024px a compact bar whose menu button opens the same navigation in a drawer. It
 * fills its container (give that a height, such as `h-dvh`): the sidebar and the bars hold still
 * and the content scrolls.
 */
export function AppShell({
  brand,
  brandMark,
  switcher,
  nav,
  activeKey,
  footer,
  topbar,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  children,
  labels: labelOverrides,
  className,
}: AppShellProps) {
  const labels = { ...defaultAppShellLabels, ...labelOverrides }
  const [uncontrolled, setUncontrolled] = useState(defaultCollapsed)
  const collapsed = collapsedProp ?? uncontrolled
  const [menuOpen, setMenuOpen] = useState(false)
  const id = useId()
  const sidebarId = `${id}-sidebar`
  const mainId = `${id}-main`

  function toggle() {
    const next = !collapsed
    if (collapsedProp === undefined) setUncontrolled(next)
    onCollapsedChange?.(next)
  }

  // The drawer belongs to the compact layout: when the window grows past it, the drawer closes.
  useEffect(() => {
    if (!menuOpen) return
    const wide = window.matchMedia('(min-width: 64rem)')
    const close = () => {
      if (wide.matches) setMenuOpen(false)
    }
    close()
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [menuOpen])

  return (
    <div
      className={cn(
        'relative flex h-full min-h-0 w-full overflow-hidden bg-page text-ink',
        className,
      )}
    >
      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-label focus:text-ink focus:shadow-raised"
      >
        {labels.skipToContent}
      </a>

      <div
        id={sidebarId}
        data-collapsed={collapsed || undefined}
        className={cn(
          'group/app-shell relative hidden h-full shrink-0 overflow-clip border-r border-line transition-[width] duration-standard ease-enter lg:flex',
          collapsed ? 'w-14' : 'w-[232px]',
        )}
      >
        <div className="flex h-full w-[232px] shrink-0 flex-col">
          <div className="relative flex h-14 shrink-0 items-center px-4">
            <div
              className={cn('flex min-w-0 flex-1 items-center', brandMark != null && COPY)}
              inert={brandMark != null && collapsed}
            >
              {brand}
            </div>
            {brandMark != null && (
              <div
                className={cn(
                  'absolute inset-y-0 left-0 flex w-14 items-center justify-center',
                  RAIL_ONLY,
                )}
                inert={!collapsed}
              >
                {brandMark}
              </div>
            )}
          </div>
          {switcher != null && (
            <div className={cn('shrink-0 px-2.5 pb-3', COPY)} inert={collapsed}>
              {switcher}
            </div>
          )}
          <nav
            aria-label={labels.navigation}
            className="min-h-0 flex-1 scrollbar-thin overflow-x-hidden overflow-y-auto overscroll-contain py-1"
          >
            <NavGroups nav={nav} activeKey={activeKey} rail collapsed={collapsed} />
          </nav>
          <div className="flex shrink-0 flex-col gap-1 border-t border-line py-2">
            <Tooltip content={labels.expand} side="right" disabled={!collapsed}>
              <button
                type="button"
                aria-expanded={!collapsed}
                aria-controls={sidebarId}
                onClick={toggle}
                className={cn(ROW, SIDEBAR_ROW, 'text-ink-2 hover:bg-hover-2 hover:text-ink')}
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center"
                  aria-hidden="true"
                >
                  <PanelLeft
                    size={18}
                    strokeWidth={1.75}
                    className={cn(
                      'transition-[rotate] duration-standard ease-standard',
                      collapsed && 'rotate-180',
                    )}
                  />
                </span>
                <span
                  className={cn(
                    'ml-2 min-w-0 flex-1 truncate text-sm leading-normal font-medium',
                    COPY,
                  )}
                >
                  {collapsed ? labels.expand : labels.collapse}
                </span>
              </button>
            </Tooltip>
            {/* The avatar of a UserMenu sits on the rail's centre line; the rest is clipped on the rail. */}
            {footer != null && <div className="flex min-w-0 items-center px-2">{footer}</div>}
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 lg:hidden">
          <Drawer open={menuOpen} onOpenChange={setMenuOpen}>
            <DrawerTrigger
              render={
                <Button
                  variant="quiet"
                  size="sm"
                  className="w-control-sm flex-none px-0"
                  aria-label={labels.openMenu}
                />
              }
            >
              <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
            </DrawerTrigger>
            <DrawerContent
              side="left"
              title={labels.navigation}
              closeLabel={labels.closeMenu}
              className="[--drawer-size:min(20rem,calc(100vw-var(--space-4)))] max-sm:[--drawer-size:min(20rem,calc(100vw-var(--space-3)))]"
            >
              {switcher != null && <div className="mb-4">{switcher}</div>}
              <nav aria-label={labels.navigation}>
                <NavGroups
                  nav={nav}
                  activeKey={activeKey}
                  rail={false}
                  collapsed={false}
                  onNavigate={() => setMenuOpen(false)}
                />
              </nav>
            </DrawerContent>
          </Drawer>
          <div className="flex min-w-0 flex-1 items-center">{brand}</div>
          {footer != null && <div className="flex flex-none items-center">{footer}</div>}
        </header>
        {topbar != null && (
          <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4 lg:px-6">
            {topbar}
          </div>
        )}
        <main
          id={mainId}
          tabIndex={-1}
          className="min-h-0 flex-1 scrollbar-thin overflow-y-auto overscroll-contain"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

export default AppShell
