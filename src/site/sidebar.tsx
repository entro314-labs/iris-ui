'use client'

import { PanelLeft } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'
import { Drawer, DrawerContent, DrawerTrigger } from '@/registry/components/drawer/drawer'
import { SearchField } from '@/registry/components/search-field/search-field'

import type { NavSection } from './nav'

/** The links of every section, filtered by a query against the label and the section title. */
function NavList({ sections, onNavigate }: { sections: NavSection[]; onNavigate?: () => void }) {
  const pathname = usePathname()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = sections
    .map((section) => ({
      ...section,
      links: q
        ? section.links.filter((link) =>
            `${link.label} ${section.title} ${link.status ?? ''}`.toLowerCase().includes(q),
          )
        : section.links,
    }))
    .filter((section) => section.links.length)
  const activeRef = useRef<HTMLAnchorElement>(null)
  // Keep the current page in view when the route changes, scrolling only the sidebar (never the page).
  useEffect(() => {
    const link = activeRef.current
    const box = link?.closest<HTMLElement>('[data-nav-scroll]')
    if (!link) return
    // In the drawer the page behind is locked, so letting the browser scroll the panel is safe.
    if (!box) {
      link.scrollIntoView({ block: 'center' })
      return
    }
    const top = link.offsetTop - box.offsetTop
    if (top < box.scrollTop + 48 || top > box.scrollTop + box.clientHeight - 48)
      box.scrollTop = top - box.clientHeight / 3
  }, [pathname])
  return (
    <nav aria-label="Documentation" className="flex min-h-0 flex-col gap-4">
      <div className="sticky -top-6 z-10 -mx-1 -mt-6 bg-page px-1 pt-6 pb-1">
        <SearchField
          label="Filter"
          placeholder="Filter components"
          value={query}
          onValueChange={setQuery}
        />
      </div>
      {shown.length ? (
        shown.map((section) => (
          <section key={section.title} aria-label={section.title}>
            <h2 className="mb-1 px-2.5 text-[11.5px] leading-[1.4] font-medium tracking-[0.01em] text-ink-3">
              {section.title}
            </h2>
            <ul className="m-0 grid list-none gap-px p-0">
              {section.links.map((link) => {
                const active = !link.href.includes('#') && pathname === link.href
                return (
                  <li key={link.href}>
                    <Link
                      ref={active ? activeRef : undefined}
                      href={link.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-2 rounded-control px-2.5 py-1.5 text-[13px] leading-[1.35] text-ink-2 no-underline transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink',
                        active &&
                          'bg-accent-tint font-medium text-accent-ink hover:bg-accent-tint hover:text-accent-ink',
                      )}
                    >
                      <span className="min-w-0 truncate">{link.label}</span>
                      {link.status && (
                        <span
                          className={cn(
                            'ml-auto flex-none text-[10.5px] leading-none font-medium',
                            link.status === 'new' ? 'text-accent-ink' : 'text-ink-3',
                          )}
                        >
                          {link.status === 'new' ? 'New' : 'Updated'}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      ) : (
        <p className="px-2.5 text-[13px] text-ink-3">Nothing matches “{query}”.</p>
      )}
    </nav>
  )
}

/**
 * Sticky sidebar on wide screens; below `lg` a bar under the header opens the same list in a
 * drawer.
 */
export function DocsSidebar({ sections }: { sections: NavSection[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <aside
        data-nav-scroll
        className="sticky top-16 hidden h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-r border-line px-4 pt-6 pb-12 lg:block"
      >
        <NavList sections={sections} />
      </aside>
      <div className="sticky top-16 z-30 flex items-center border-b border-line bg-page/90 px-4 py-2 backdrop-blur lg:hidden">
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            <button
              type="button"
              className="inline-flex h-control-sm cursor-pointer items-center gap-2 rounded-button px-3 text-[13px] font-medium text-ink hover:bg-hover"
            >
              <PanelLeft size={16} aria-hidden="true" />
              Browse
            </button>
          </DrawerTrigger>
          <DrawerContent side="left" title="Browse Iris UI">
            <NavList sections={sections} onNavigate={() => setOpen(false)} />
          </DrawerContent>
        </Drawer>
      </div>
    </>
  )
}
