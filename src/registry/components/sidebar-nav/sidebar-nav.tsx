'use client'

import {
  Check,
  ChevronDown,
  House,
  LogOut,
  Newspaper,
  PanelLeft,
  Plus,
  Search,
  Settings,
  SquarePen,
  UserPlus,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import GlideMenu from '@/registry/components/glide-menu/glide-menu'

/* ─────────────────────────────────────────────────────────
 * SIDEBAR NAV
 * Shared by the design-system preview and the harness shell:
 * compact workspace switcher, primary navigation, searchable
 * chat history, and a collapse that preserves icon alignment.
 * ───────────────────────────────────────────────────────── */

/* an ErmisAI newsroom */
const WORKSPACE = { key: 'aegean-evening-desk', name: 'Aegean evening desk', monogram: 'A' }

const NAV_ITEMS = [
  { key: 'home', label: 'Home', icon: <House size={18} /> },
  { key: 'invite', label: 'Invite members', icon: <UserPlus size={18} />, count: '3/5' },
]

export interface SidebarRecent {
  id: string
  label: string
  prompt?: string
}

const DEFAULT_RECENTS: SidebarRecent[] = [
  { id: 'bond-yields', label: 'Greek bond yields conflicts' },
  { id: 'queue', label: 'Review queue this morning' },
  { id: 'ferry', label: 'Ferry strike quick brief' },
  { id: 'workload', label: 'Desk workload summary' },
  { id: 'source', label: 'Retire a stale source' },
  { id: 'digest', label: 'Friday digest block' },
  { id: 'ecb', label: 'Localize the ECB draft' },
  { id: 'corridor', label: 'Black Sea corridor sources' },
]

interface SidebarNavProps {
  activeTitle?: string | null
  className?: string
  fill?: boolean
  onNewChat?: () => void
  onPick?: (id: string, label: string, prompt?: string) => void
  /** Controlled primary-nav selection (e.g. "home" | "invite") */
  activeNav?: string
  onNavigate?: (key: string) => void
  /** Footer call-to-action — defaults to the demo "Upgrade" button */
  footerLabel?: string
  footerIcon?: ReactNode
  onFooterClick?: () => void
  recents?: SidebarRecent[]
  variant?: string
}

const SIDEBAR_MOTION = {
  expandedWidth: 224,
  collapsedWidth: 52,
  duration: motionTokens.duration.standard * 1000,
  copyDuration: motionTokens.duration.exit * 1000,
  copyOffset: 8,
  easing: 'var(--ease-enter)',
}

/* ─────────────────────────────────────────────────────────
 * CHAT SEARCH STORYBOARD
 *
 *   0ms   search is triggered; Chats label begins fading
 *   0ms   field grows right → left from the search control
 * 180ms   field fills the row; cursor is focused and ready
 * ───────────────────────────────────────────────────────── */
/* The sidebar is one persistent 224px tree clipped by a 52px shell; every rail glyph stays centred at x=26 in both
 * states. Collapsing (data-sidebar-collapsed on the aside, read through group/sidebar) narrows rows to 36px and fades
 * the copy out with a small leftward shift, on the copy duration set inline on the aside. */
const COLLAPSIBLE_ROW =
  'w-[208px] duration-(--sidebar-copy-duration) ease-(--sidebar-easing) group-data-[sidebar-collapsed=true]/sidebar:w-9'
const COPY =
  'translate-x-0 opacity-100 transition-[opacity,translate] duration-(--sidebar-copy-duration) ease-[var(--ease-standard),var(--sidebar-easing)] group-data-[sidebar-collapsed=true]/sidebar:pointer-events-none group-data-[sidebar-collapsed=true]/sidebar:-translate-x-(--sidebar-copy-offset) group-data-[sidebar-collapsed=true]/sidebar:opacity-0'
/* header controls fade on the copy duration; the open-state ones hide when collapsed, the expand control shows */
const HIDE_COLLAPSED =
  'duration-(--sidebar-copy-duration) ease-standard group-data-[sidebar-collapsed=true]/sidebar:pointer-events-none group-data-[sidebar-collapsed=true]/sidebar:opacity-0'

const CHAT_SEARCH_MOTION = {
  duration: motionTokens.duration.exit * 1000,
  closedWidth: 28,
  easing: 'var(--ease-enter)',
}

function GlideGroup({ children }: { children: ReactNode }) {
  return (
    <GlideMenu
      rowSelector="[data-row]"
      highlightClassName="right-2 left-2 rounded-chip bg-hover-2 group-data-[sidebar-collapsed=true]/sidebar:right-auto group-data-[sidebar-collapsed=true]/sidebar:w-9"
      className="group/glide flex flex-col gap-px"
    >
      {children}
    </GlideMenu>
  )
}

function RailButton({
  icon,
  label,
  active = false,
  count,
  onClick,
}: {
  icon: ReactNode
  label: string
  active?: boolean
  count?: string
  onClick?: () => void
}) {
  return (
    <button
      data-row
      type="button"
      onClick={onClick}
      className={cn(
        'relative z-10 mx-2 flex h-8 items-center rounded-control px-2 text-left transition-[width,background-color,color,transform] active:scale-[0.98]',
        COLLAPSIBLE_ROW,
        active && 'bg-hover-2 group-hover/glide:bg-transparent',
      )}
    >
      <span
        className={`flex size-5 shrink-0 items-center justify-center ${active ? 'text-ink' : 'text-ink-2'}`}
      >
        {icon}
      </span>
      <span
        className={cn(
          'ml-1.5 min-w-0 flex-1 truncate text-sm leading-normal font-medium',
          COPY,
          active ? 'text-ink' : 'text-ink-2',
        )}
      >
        {label}
      </span>
      {count && (
        <span
          className={cn(
            'mr-2 shrink-0 text-xs leading-normal font-medium text-ink-3 tabular-nums',
            COPY,
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

function WorkspaceMenu({
  position,
  onClose,
}: {
  position: { top: number; left: number }
  onClose: () => void
}) {
  return createPortal(
    <div
      data-workspace-menu
      className="fixed z-50 w-64 origin-top-left animate-sidebar-nav-menu-in rounded-panel bg-surface p-1.5 shadow-overlay"
      style={{ top: position.top, left: position.left }}
    >
      <GlideMenu
        className="flex flex-col gap-px"
        highlightClassName="inset-x-0 rounded-[calc(var(--radius-panel)-6px)] bg-hover-2"
      >
        <button
          data-menu-row
          type="button"
          onClick={onClose}
          className="relative z-10 flex h-10 w-full items-center gap-1.5 rounded-[calc(var(--radius-panel)-6px)] px-2 text-left"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-chip bg-ink text-caption font-semibold text-surface">
            {WORKSPACE.monogram}
          </span>
          <span className="min-w-0 flex-1 truncate text-label font-medium text-ink">
            {WORKSPACE.name}
          </span>
          <span className="shrink-0 text-ink">
            <Check size={18} />
          </span>
        </button>
        <div className="my-1 h-px bg-line" />
        {[
          { label: 'New workspace', icon: <Plus size={16} /> },
          { label: 'Workspace settings', icon: <Settings size={16} /> },
          { label: 'Invite members', icon: <UserPlus size={16} /> },
        ].map((item) => (
          <button
            key={item.label}
            data-menu-row
            type="button"
            onClick={onClose}
            className="relative z-10 flex h-9 w-full items-center gap-1.5 rounded-[calc(var(--radius-panel)-6px)] px-2 text-left"
          >
            <span className="flex size-5 shrink-0 items-center justify-center text-ink-2">
              {item.icon}
            </span>
            <span className="min-w-0 flex-1 truncate text-label text-ink">{item.label}</span>
          </button>
        ))}
        <div className="my-1 h-px bg-line" />
        <button
          data-menu-row
          type="button"
          onClick={onClose}
          className="relative z-10 flex h-9 w-full items-center gap-1.5 rounded-[calc(var(--radius-panel)-6px)] px-2 text-left"
        >
          <span className="flex size-5 shrink-0 items-center justify-center text-ink-2">
            <LogOut size={16} />
          </span>
          <span className="min-w-0 flex-1 truncate text-label text-ink">Sign out</span>
        </button>
      </GlideMenu>
    </div>,
    document.body,
  )
}

export default function SidebarNav({
  activeTitle,
  className = '',
  fill = false,
  onNewChat,
  onPick,
  activeNav,
  onNavigate,
  footerLabel = 'Upgrade',
  footerIcon,
  onFooterClick,
  recents = DEFAULT_RECENTS,
}: SidebarNavProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [internalNav, setInternalNav] = useState('chats')
  const currentNav = activeNav ?? internalNav
  const selectNav = (key: string) => {
    setInternalNav(key)
    onNavigate?.(key)
  }
  const [demoActiveTitle, setDemoActiveTitle] = useState<string | null>(null)
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [workspacePosition, setWorkspacePosition] = useState({ top: 0, left: 0 })
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const workspaceButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const selectedTitle = activeTitle === undefined ? demoActiveTitle : activeTitle
  const visibleRecents = recents.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  )

  useEffect(() => {
    if (!workspaceOpen) return
    const close = (event: PointerEvent) => {
      const target = event.target as Element
      if (!target.closest('[data-workspace-trigger]') && !target.closest('[data-workspace-menu]')) {
        setWorkspaceOpen(false)
      }
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [workspaceOpen])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  const collapse = () => {
    setCollapsed(true)
    setWorkspaceOpen(false)
    setSearchOpen(false)
    setQuery('')
  }

  return (
    <aside
      data-sidebar-collapsed={collapsed}
      aria-label="Workspace navigation"
      className={`group/sidebar relative flex shrink-0 overflow-hidden transition-[width] ${fill ? 'h-full' : 'h-[600px]'} ${className}`}
      style={
        {
          width: collapsed ? SIDEBAR_MOTION.collapsedWidth : SIDEBAR_MOTION.expandedWidth,
          transitionDuration: `${SIDEBAR_MOTION.duration}ms`,
          transitionTimingFunction: SIDEBAR_MOTION.easing,
          '--sidebar-copy-duration': `${SIDEBAR_MOTION.copyDuration}ms`,
          '--sidebar-copy-offset': `${SIDEBAR_MOTION.copyOffset}px`,
          '--sidebar-easing': SIDEBAR_MOTION.easing,
        } as CSSProperties
      }
    >
      <div className="flex min-h-0 w-[224px] shrink-0 flex-col">
        <div className="relative mb-2.5 h-10 shrink-0">
          <button
            ref={workspaceButtonRef}
            data-workspace-trigger
            type="button"
            aria-expanded={workspaceOpen}
            aria-hidden={collapsed}
            tabIndex={collapsed ? -1 : 0}
            onClick={() => {
              if (!workspaceOpen && workspaceButtonRef.current) {
                const rect = workspaceButtonRef.current.getBoundingClientRect()
                setWorkspacePosition({ top: rect.bottom + 6, left: rect.left })
              }
              setWorkspaceOpen((open) => !open)
            }}
            className="absolute top-1 left-2 flex h-8 w-[164px] items-center rounded-button px-2.5 text-left transition-[background-color,transform] duration-instant group-data-[sidebar-collapsed=true]/sidebar:pointer-events-none hover:bg-hover-2 active:scale-[0.99]"
          >
            <span
              className={cn(
                'flex size-5 shrink-0 items-center justify-center text-ink',
                HIDE_COLLAPSED,
              )}
            >
              <Newspaper size={18} />
            </span>
            <span
              className={cn(
                'ml-1.5 min-w-0 flex-1 truncate text-sm leading-normal font-medium text-ink-2',
                COPY,
              )}
            >
              {WORKSPACE.name}
            </span>
            <span className={cn('ml-1 flex shrink-0 text-ink-3', COPY)}>
              <ChevronDown size={16} />
            </span>
          </button>

          {workspaceOpen && (
            <WorkspaceMenu position={workspacePosition} onClose={() => setWorkspaceOpen(false)} />
          )}

          <button
            type="button"
            aria-label="Collapse sidebar"
            aria-hidden={collapsed}
            tabIndex={collapsed ? -1 : 0}
            onClick={collapse}
            className={cn(
              'absolute top-1 right-2 flex size-8 items-center justify-center rounded-button text-ink-3 transition-[opacity,background-color,color] hover:bg-hover-2 hover:text-ink',
              HIDE_COLLAPSED,
            )}
          >
            <PanelLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Expand sidebar"
            aria-hidden={!collapsed}
            tabIndex={collapsed ? 0 : -1}
            onClick={() => setCollapsed(false)}
            className="pointer-events-none absolute top-0.5 left-2 flex size-9 items-center justify-center rounded-button text-ink-3 opacity-0 transition-[opacity,background-color,color] duration-(--sidebar-copy-duration) ease-standard group-data-[sidebar-collapsed=true]/sidebar:pointer-events-auto group-data-[sidebar-collapsed=true]/sidebar:opacity-100 hover:bg-hover-2 hover:text-ink"
          >
            <PanelLeft size={18} className="rotate-180" />
          </button>
        </div>

        <GlideGroup>
          <RailButton
            icon={<SquarePen size={18} />}
            label="New chat"
            onClick={() => {
              if (activeTitle === undefined) setDemoActiveTitle(null)
              selectNav('chats')
              onNewChat?.()
            }}
          />
          {NAV_ITEMS.map((item) => (
            <RailButton
              key={item.key}
              icon={item.icon}
              label={item.label}
              count={item.count}
              active={currentNav === item.key}
              onClick={() => selectNav(item.key)}
            />
          ))}
        </GlideGroup>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          <div className={cn('relative mx-2 mb-1 h-8', COPY)}>
            <div
              aria-hidden={searchOpen}
              className={`absolute inset-0 flex items-center gap-1.5 px-2 text-label-sm font-medium text-ink-3 transition-[opacity,transform] ${searchOpen ? 'pointer-events-none -translate-x-1 opacity-0' : 'translate-x-0 opacity-100'}`}
              style={{
                transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms`,
                transitionTimingFunction: CHAT_SEARCH_MOTION.easing,
              }}
            >
              <ChevronDown size={16} />
              <span>Chats</span>
            </div>

            <button
              type="button"
              aria-label="Search chats"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(true)}
              className={`absolute top-0 right-0 z-10 flex size-8 items-center justify-center rounded-button text-ink-3 transition-[opacity,background-color,color,transform] hover:bg-hover-2 hover:text-ink active:scale-[0.96] ${searchOpen ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
              style={{ transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms` }}
            >
              <Search size={16} />
            </button>

            <div
              className={`absolute top-0 right-0 z-20 flex h-8 items-center overflow-hidden rounded-control bg-field text-ink-3 shadow-hairline transition-[width,opacity] focus-within:text-ink-2 ${searchOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
              style={{
                width: searchOpen ? '100%' : CHAT_SEARCH_MOTION.closedWidth,
                transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms`,
                transitionTimingFunction: CHAT_SEARCH_MOTION.easing,
              }}
            >
              <span className="ml-2 flex shrink-0 items-center justify-center">
                <Search size={15} />
              </span>
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setSearchOpen(false)
                    setQuery('')
                  }
                }}
                placeholder="Search chats"
                aria-label="Search chat history"
                className="ml-1.5 min-w-0 flex-1 bg-transparent text-label font-medium text-ink outline-none placeholder:text-ink-3"
              />
              <button
                type="button"
                aria-label="Close chat search"
                onClick={() => {
                  setSearchOpen(false)
                  setQuery('')
                }}
                className="flex size-8 shrink-0 items-center justify-center rounded-button text-ink-3 transition-[background-color,color,transform] duration-fast hover:bg-hover-2 hover:text-ink active:scale-[0.96]"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <GlideGroup>
            {visibleRecents.map((item) => {
              const active = item.label === selectedTitle
              return (
                <button
                  key={item.id}
                  data-row
                  type="button"
                  title={item.label}
                  onClick={() => {
                    selectNav('chats')
                    if (activeTitle === undefined) setDemoActiveTitle(item.label)
                    onPick?.(item.id, item.label, item.prompt)
                  }}
                  className={cn(
                    'relative z-10 mx-2 flex h-8 items-center rounded-control px-2 text-left transition-[width,background-color,color,transform] active:scale-[0.98]',
                    COLLAPSIBLE_ROW,
                    active && 'bg-hover-2 group-hover/glide:bg-transparent',
                  )}
                >
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-sm leading-normal font-medium',
                      COPY,
                      active ? 'text-ink' : 'text-ink-2',
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              )
            })}
            {query && visibleRecents.length === 0 && (
              <div className={cn('mx-2 px-2 py-2 text-label-sm text-ink-3', COPY)}>
                No chats found
              </div>
            )}
          </GlideGroup>
        </div>

        <div className={cn('mx-2 mt-3 w-[208px] border-t border-line pt-3', COPY)}>
          <button
            type="button"
            onClick={onFooterClick ?? onNewChat}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-button bg-hover-2 text-label-sm font-medium text-ink transition-[background-color,transform] duration-fast hover:bg-line-strong active:scale-[0.98]"
          >
            {footerIcon}
            {footerLabel}
          </button>
        </div>
      </div>
    </aside>
  )
}
