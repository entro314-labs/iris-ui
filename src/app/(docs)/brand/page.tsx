import fs from 'node:fs'
import path from 'node:path'

import { marked } from 'marked'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import {
  BackgroundsVisual,
  ColourVisual,
  FocusVisual,
  IconsVisual,
  MotionVisual,
  ShapeVisual,
  SpacingVisual,
  TypeVisual,
} from '@/site/brand/visuals'
import { BRAND_SECTIONS } from '@/site/nav'
import { ui } from '@/site/ui'

export const metadata: Metadata = {
  title: 'Brand book',
  description: "Iris UI's principles, writing rules, colour, type, spacing, shape and motion.",
}

/** The live specimen shown under each section heading, before its written rules. */
const VISUALS: Partial<Record<(typeof BRAND_SECTIONS)[number]['id'], ReactNode>> = {
  colour: <ColourVisual />,
  type: <TypeVisual />,
  spacing: <SpacingVisual />,
  shape: <ShapeVisual />,
  backgrounds: <BackgroundsVisual />,
  motion: <MotionVisual />,
  focus: <FocusVisual />,
  iconography: <IconsVisual />,
}

/**
 * Design-system/README.md split at its `## ` headings: the intro, then one entry per section, in
 * order. Sections pair with BRAND_SECTIONS by position, so the README and the sidebar stay in the
 * same order.
 */
function sections() {
  const md = fs.readFileSync(path.join(process.cwd(), 'design-system', 'README.md'), 'utf8')
  const [intro = '', ...rest] = md.split(/^## /m)
  if (rest.length !== BRAND_SECTIONS.length)
    throw new Error(
      `design-system/README.md has ${rest.length} sections; BRAND_SECTIONS lists ${BRAND_SECTIONS.length}`,
    )
  return {
    intro: marked.parse(intro, { async: false }),
    parts: rest.map((chunk, i) => {
      const [heading = '', ...body] = chunk.split('\n')
      return {
        ...BRAND_SECTIONS[i]!,
        heading,
        html: marked.parse(body.join('\n'), { async: false }),
      }
    }),
  }
}

export default function Brand() {
  const { intro, parts } = sections()
  return (
    <main id="main-content" tabIndex={-1} className={`${ui.main} max-w-[1040px]`}>
      <p className={ui.eyebrow}>Guidelines</p>
      <h1 className={ui.title}>Brand book</h1>
      <div
        className={cn(ui.prose, 'mt-3 max-w-[680px] text-base text-ink-2')}
        dangerouslySetInnerHTML={{ __html: intro }}
      />
      {parts.map((part) => (
        <section
          key={part.id}
          id={part.id}
          className="mt-14 scroll-mt-24 border-t border-line pt-8"
        >
          <h2 className="mb-5 text-title leading-snug font-semibold tracking-body text-ink">
            {part.heading}
          </h2>
          {VISUALS[part.id]}
          <div
            className={`${ui.prose} max-w-[720px]`}
            dangerouslySetInnerHTML={{ __html: part.html }}
          />
        </section>
      ))}
    </main>
  )
}
