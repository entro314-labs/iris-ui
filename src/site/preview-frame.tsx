'use client'

import { useEffect, useRef, useState } from 'react'

import { ui } from '@/site/ui'

import { useTheme } from './theme'

/**
 * A card's live preview in an iframe, in the page's current theme. Cards whose marker sets a layout
 * width (full-width blocks) are laid out at that width and scaled down to fit, like the
 * design-system frame does.
 */
export function PreviewFrame({
  card,
  height,
  width,
}: {
  card: string
  height: number
  width: number | null
}) {
  const [theme] = useTheme()
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = box.current
    if (!el || !width) return
    const observer = new ResizeObserver(
      ([entry]) => entry && setScale(Math.min(1, entry.contentRect.width / width)),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [width])
  const url = `/preview/${card}?theme=${theme}`
  return (
    <div>
      <div ref={box} className={ui.frame} style={{ height: height * scale }}>
        {/* oxlint-disable-next-line react/iframe-missing-sandbox -- loads this site's own /preview pages, which need scripts and same-origin storage; a sandbox allowing both protects nothing */}
        <iframe
          title={`${card} preview`}
          src={url}
          loading="lazy"
          style={
            width
              ? { width, height, transform: `scale(${scale})`, transformOrigin: '0 0' }
              : { width: '100%', height }
          }
        />
      </div>
      <a className="mt-2 inline-block text-sm text-accent-ink underline" href={url}>
        Open {card} preview
      </a>
    </div>
  )
}
