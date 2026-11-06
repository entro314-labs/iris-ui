'use client'

import { usePathname } from 'next/navigation'

import { SiteFooter } from '@/registry/blocks/site-footer/site-footer'
import { SiteHeader } from '@/registry/blocks/site-header/site-header'

import { IrisMark, MarkMenu } from './mark'
import { useTheme } from './theme'

const NAV = [
  { value: 'components', label: 'Components', href: '/components' },
  { value: 'blocks', label: 'Blocks', href: '/components#blocks' },
  { value: 'registry', label: 'Install', href: '/components#install' },
  { value: 'brand', label: 'Brand book', href: '/brand' },
]

export function Header({ current }: { current?: string }) {
  const [theme, setTheme] = useTheme()
  const other = theme === 'dark' ? 'light' : 'dark'
  return (
    <SiteHeader
      variant="simple"
      brand={{ name: 'Iris UI', href: '/', mark: <MarkMenu /> }}
      items={NAV}
      current={current}
      secondaryAction={{
        label: other === 'dark' ? 'Dark mode' : 'Light mode',
        onClick: () => setTheme(other),
      }}
      primaryAction={{ label: 'Browse components', href: '/components' }}
    />
  )
}

/** The header on docs pages: the current section follows the route (blocks are listed by name). */
export function DocsHeader({ blocks }: { blocks: string[] }) {
  const pathname = usePathname()
  const name = pathname.split('/')[2]
  const current = pathname.startsWith('/brand')
    ? 'brand'
    : name && blocks.includes(name)
      ? 'blocks'
      : 'components'
  return <Header current={current} />
}

export function Footer() {
  return (
    <SiteFooter
      variant="columns"
      brand={{ name: 'Iris UI', href: '/', mark: <IrisMark size={20} /> }}
      tagline="Interface pieces for products that think out loud."
      year={2026}
      columns={[
        {
          title: 'Library',
          links: [
            { label: 'Components', href: '/components' },
            { label: 'Blocks', href: '/components#blocks' },
            { label: 'Registry', href: '/r/registry.json' },
          ],
        },
        {
          title: 'Guides',
          links: [
            { label: 'Brand book', href: '/brand' },
            { label: 'Install', href: '/components#install' },
          ],
        },
      ]}
      legal={[{ label: 'MIT license', href: 'https://opensource.org/license/mit' }]}
      socials={[]}
      status={null}
      newsletter={null}
    />
  )
}
