import { GROUPS, changedItems, items } from './catalog'
import type { ItemStatus } from './catalog'

export interface NavLink {
  label: string
  href: string
  tags?: string[]
  status?: ItemStatus
}

export interface NavSection {
  title: string
  links: NavLink[]
}

/** Brand-book sections, in page order; their ids are the anchors the brand page renders. */
export const BRAND_SECTIONS = [
  { id: 'principles', label: 'Principles' },
  { id: 'content', label: 'Writing' },
  { id: 'colour', label: 'Colour' },
  { id: 'type', label: 'Type' },
  { id: 'spacing', label: 'Spacing and layout' },
  { id: 'shape', label: 'Shape and elevation' },
  { id: 'backgrounds', label: 'Backgrounds' },
  { id: 'motion', label: 'Motion and states' },
  { id: 'focus', label: 'Focus and accessibility' },
  { id: 'iconography', label: 'Iconography' },
  { id: 'using', label: 'Using the components' },
] as const

const byGroup = (group: string) =>
  items
    .filter((item) => item.meta.group === group)
    .map((item) => ({
      label: item.meta.export ?? item.title,
      href: `/components/${item.name}`,
      status: item.meta.status,
      tags: item.meta.tags,
    }))
    .toSorted((a, b) => a.label.localeCompare(b.label))

/**
 * The docs sidebar: getting started, the brand book's foundations, then every component by group
 * and the blocks.
 */
export function docsNav(): NavSection[] {
  return [
    {
      title: 'Get started',
      links: [
        { label: 'Overview', href: '/components' },
        ...(changedItems().length ? [{ label: "What's new", href: '/components#new' }] : []),
        { label: 'Install', href: '/components#install' },
        { label: 'Brand book', href: '/brand' },
      ],
    },
    {
      title: 'Foundations',
      links: BRAND_SECTIONS.map((s) => ({ label: s.label, href: `/brand#${s.id}` })),
    },
    ...GROUPS.map((group) => ({ title: group, links: byGroup(group) })).filter(
      (s) => s.links.length,
    ),
    {
      title: 'Foundation and helpers',
      links: items
        .filter((item) => !item.meta.group)
        .map((item) => ({
          label: item.title,
          tags: item.meta.tags,
          href: `/components/${item.name}`,
        })),
    },
  ]
}
