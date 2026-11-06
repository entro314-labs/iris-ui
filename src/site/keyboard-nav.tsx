'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Elements that use the arrow keys themselves, where a page shortcut would get in the way. */
const OWN_ARROWS =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [role="spinbutton"], [role="tab"], [role="radio"], [role="menuitem"], [role="option"], [role="grid"] *'

/**
 * ← and → open the previous and next component in the group. Only bare arrow presses on the page
 * itself count: not with a modifier, not inside a field or a control that uses arrows, and not
 * inside the preview frames (keys there never reach this page).
 */
export function KeyboardNav({ previous, next }: { previous?: string; next?: string }) {
  const router = useRouter()
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest(OWN_ARROWS)) return
      const href =
        event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : undefined
      if (!href) return
      event.preventDefault()
      router.push(href)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previous, next, router])
  return null
}
