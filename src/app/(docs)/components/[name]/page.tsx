import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { cn } from '@/lib/utils'
import { cardSize, groupSlug, items, previewsFor, readCard } from '@/site/catalog'
import type { RegistryItem } from '@/site/catalog'
import { importLine, readmeHtml } from '@/site/docs'
import { InstallCommand } from '@/site/install-command'
import { KeyboardNav } from '@/site/keyboard-nav'
import { PageActions } from '@/site/page-actions'
import { PreviewFrame } from '@/site/preview-frame'
import { StatusBadge } from '@/site/status-badge'
import { ui } from '@/site/ui'
import { baseUrl } from '@/site/urls'

export const dynamicParams = false

export function generateStaticParams() {
  return items.map((item) => ({ name: item.name }))
}

const find = (name: string) => items.find((item) => item.name === name)

/** An item's name as the sidebar and the page show it. */
const label = (entry: RegistryItem) => entry.meta.export ?? entry.title

/** The items before and after this one in its sidebar group, which is sorted by name. */
function neighbours(item: RegistryItem) {
  const group = items
    .filter((entry) => entry.meta.group === item.meta.group)
    .toSorted((a, b) => label(a).localeCompare(label(b)))
  const at = group.findIndex((entry) => entry.name === item.name)
  return { previous: group[at - 1], next: group[at + 1] }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>
}): Promise<Metadata> {
  const item = find((await params).name)
  return item ? { title: item.meta.export ?? item.title, description: item.description } : {}
}

export default async function ComponentPage({ params }: { params: Promise<{ name: string }> }) {
  const item = find((await params).name)
  if (!item) notFound()
  const readme = item.meta.export ? readCard(item.meta.export, 'README.md') : null
  const imp = importLine(item, readme)
  const previews = previewsFor(item).map((card) => ({
    card,
    ...cardSize(readCard(card, 'preview.html') ?? ''),
  }))
  const { previous, next } = neighbours(item)
  return (
    <>
      <main id="main-content" tabIndex={-1} className={ui.main}>
        <p className={ui.eyebrow}>
          <Link href="/components">Components</Link>
          {item.meta.group && (
            <>
              {' / '}
              <Link href={`/components#${groupSlug(item.meta.group)}`}>{item.meta.group}</Link>
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className={ui.title}>{label(item)}</h1>
          <StatusBadge status={item.meta.status} size="md" />
          <div className="ml-auto">
            <PageActions
              markdownPath={`/components/${item.name}.md`}
              markdownUrl={`${baseUrl}/components/${item.name}.md`}
              name={label(item)}
            />
          </div>
        </div>
        <p className={ui.lede}>{item.description}</p>
        {item.meta.status === 'updated' && item.meta.changes && (
          <p className={ui.changes}>
            <b>What changed</b> {item.meta.changes}
          </p>
        )}

        <section className={ui.section}>
          <h2>Install</h2>
          <InstallCommand url={`${baseUrl}/r/${item.name}.json`} />
          {imp && <pre className={`${ui.code} mt-2`}>{imp}</pre>}
          <div className={ui.meta}>
            <span>
              Registry item <code>{item.name}</code>
            </span>
            {item.registryDependencies.length > 0 && (
              <span>
                Declared prerequisites{' '}
                {item.registryDependencies.map((dep, i) => (
                  <span key={dep}>
                    {i ? ', ' : ''}
                    <Link href={`/components/${dep}`}>{dep}</Link>
                  </span>
                ))}
              </span>
            )}
            <a href={`/r/${item.name}.json`}>Full dependencies and files (JSON)</a>
          </div>
        </section>

        {previews.length > 0 && (
          <section className={ui.section}>
            <h2>Preview</h2>
            <div className={ui.frames}>
              {previews.map((p) => (
                <PreviewFrame key={p.card} card={p.card} height={p.height} width={p.width} />
              ))}
            </div>
          </section>
        )}

        {readme && (
          <section className={ui.section}>
            {/* The README's first paragraph is the summary this page already shows as its lede. */}
            <div
              className={cn(ui.prose, '[&>h1:first-child+p]:hidden')}
              dangerouslySetInnerHTML={{ __html: readmeHtml(readme) }}
            />
          </section>
        )}

        <KeyboardNav
          previous={previous && `/components/${previous.name}`}
          next={next && `/components/${next.name}`}
        />
        {(previous || next) && (
          <nav aria-label={`More in ${item.meta.group ?? 'the catalogue'}`} className={ui.pager}>
            {previous ? (
              <Link href={`/components/${previous.name}`} rel="prev">
                <span>
                  <ArrowLeft size={13} aria-hidden="true" /> Previous{' '}
                  <kbd className={ui.kbd}>←</kbd>
                </span>
                <b>{label(previous)}</b>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/components/${next.name}`} rel="next" className="text-right">
                <span className="justify-end">
                  <kbd className={ui.kbd}>→</kbd> Next <ArrowRight size={13} aria-hidden="true" />
                </span>
                <b>{label(next)}</b>
              </Link>
            )}
          </nav>
        )}
      </main>
    </>
  )
}
