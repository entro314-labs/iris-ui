import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

type Modality = 'keyboard' | 'pointer'

/**
 * Focus that a script moves during a pointer interaction, kept free of a focus ring. Chromium draws
 * the ring on script focus unless a pointer press came last, and hands it from one element to the
 * next, so a dialog opened with a click would ring its first button, and a menu closed with a click
 * would ring its trigger. Keyboard focus keeps its ring.
 *
 * `focus(element)` moves focus with a ring only after keyboard input. `content` goes on a Radix
 * content element: it records the element focused at open, focuses the content itself on a pointer
 * open (its own tab stop never rings), and on close returns focus to `opener`, else the recorded
 * element, without a ring after a pointer, unless a press on another control took focus already.
 * Pass only `onCloseAutoFocus` to a Select content, which has no open hook. The returned object
 * never changes, so it is safe in effect dependencies.
 */
export function usePointerFocus(opener?: RefObject<HTMLElement | null>) {
  const [api] = useState(() => {
    // Pointer until a key is pressed: focus a page moves on its own, before any input, shows no ring either.
    const modality: { current: Modality } = { current: 'pointer' }
    let recorded: HTMLElement | null = null
    return {
      modality,
      focus: (element: HTMLElement | null | undefined, options?: FocusOptions) => {
        element?.focus({ ...options, focusVisible: modality.current === 'keyboard' })
      },
      content: {
        onOpenAutoFocus: (event: Event) => {
          recorded = document.activeElement instanceof HTMLElement ? document.activeElement : null
          if (modality.current !== 'pointer' || !(event.currentTarget instanceof HTMLElement))
            return
          event.preventDefault()
          event.currentTarget.focus({ preventScroll: true })
        },
        onCloseAutoFocus: (event: Event) => {
          const focused = document.activeElement
          const inside =
            event.currentTarget instanceof Node &&
            focused !== null &&
            event.currentTarget.contains(focused)
          if (modality.current !== 'pointer' || (focused && focused !== document.body && !inside))
            return
          event.preventDefault()
          ;(opener?.current ?? recorded)?.focus({ focusVisible: false })
        },
      },
    }
  })
  useEffect(() => {
    const onKey = () => {
      api.modality.current = 'keyboard'
    }
    const onPointer = () => {
      api.modality.current = 'pointer'
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [api])
  return api
}
