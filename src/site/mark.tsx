'use client'

import { useEffect, useState } from 'react'

import { ContextMenu } from '@/registry/components/context-menu/context-menu'

import { MARK_SVG } from './mark-svg'

/** Saves a blob under a file name through a temporary link. */
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * The header mark with a right-click (or long-press) menu for the brand assets: copy the mark as
 * SVG, download it as SVG or as the 180 px PNG app icon, or open the brand book. A plain click
 * still follows the brand link.
 */
export function MarkMenu({ size }: { size?: number }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!failed) return
    const timer = window.setTimeout(() => setFailed(false), 6000)
    return () => window.clearTimeout(timer)
  }, [failed])
  return (
    <span className="relative inline-flex">
      {failed && (
        <span
          role="alert"
          className="absolute top-full left-0 z-50 mt-2 w-52 rounded-control bg-surface p-3 text-sm text-ink shadow-raised"
        >
          PNG download failed. Try the mark menu again.
        </span>
      )}
      <ContextMenu
        label="Iris UI mark"
        items={[
          {
            id: 'copy-svg',
            label: 'Copy mark as SVG',
            onSelect: () => {
              void Promise.resolve()
                .then(async () => navigator.clipboard.writeText(MARK_SVG))
                .catch(() =>
                  save(new Blob([MARK_SVG], { type: 'image/svg+xml' }), 'iris-ui-mark.svg'),
                )
            },
          },
          {
            id: 'download-svg',
            label: 'Download mark as SVG',
            onSelect: () =>
              save(new Blob([MARK_SVG], { type: 'image/svg+xml' }), 'iris-ui-mark.svg'),
          },
          {
            id: 'download-png',
            label: 'Download app icon as PNG',
            onSelect: () => {
              setFailed(false)
              void fetch('/apple-icon.png')
                .then(async (response) => {
                  if (!response.ok) throw new Error(`Icon request failed with ${response.status}`)
                  return response.blob()
                })
                .then((blob) => save(blob, 'iris-ui-icon-180.png'))
                .catch(() => setFailed(true))
            },
          },
          {
            id: 'brand',
            label: 'Open the brand book',
            onSelect: () => window.location.assign('/brand'),
          },
        ]}
      >
        <IrisMark size={size} />
      </ContextMenu>
    </span>
  )
}

/**
 * The Iris UI mark, Bloom, drawn inline beside the name in the header and footer. Same geometry as
 * src/app/icon.svg, the favicon; change both together. Decorative: the name next to it is the
 * link's text.
 */
export function IrisMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className="block flex-none"
    >
      {/* tokens-allow: brand mark, fixed colours shared with icon.svg and the exported SVG */}
      <rect width="64" height="64" rx="15" fill="#2580F2" />
      {/* tokens-allow: brand mark, fixed colours shared with icon.svg and the exported SVG */}
      <g fill="#FFFFFF" fillOpacity="0.78" transform="rotate(15 32 32)">
        <ellipse cx="32" cy="21" rx="8.5" ry="13.5" />
        <ellipse cx="32" cy="21" rx="8.5" ry="13.5" transform="rotate(120 32 32)" />
        <ellipse cx="32" cy="21" rx="8.5" ry="13.5" transform="rotate(240 32 32)" />
      </g>
    </svg>
  )
}
