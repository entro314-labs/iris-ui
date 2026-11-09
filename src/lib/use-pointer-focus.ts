import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

type Modality = 'keyboard' | 'pointer'
/** How a popup was opened or closed, as Base UI reports it to `initialFocus` and `finalFocus`. */
type InteractionType = 'mouse' | 'touch' | 'pen' | 'keyboard' | ''

/**
 * Focus that a script moves during a pointer interaction, kept free of a focus ring. Chromium draws
 * the ring on script focus unless a pointer press came last, and hands it from one element to the
 * next, so a dialog opened with a click would ring its first button, and a menu closed with a click
 * would ring its trigger. Keyboard focus keeps its ring.
 *
 * `focus(element)` moves focus with a ring only after keyboard input. `content` goes on a Base UI
 * popup as its `initialFocus` and `finalFocus`: on open it records the element focused at the time
 * and, after a pointer, focuses `popup` itself (its own tab stop never rings) rather than its first
 * control; on a pointer close it returns focus to `opener`, else the recorded element, without a
 * ring, unless a press on another control took focus already. A keyboard open or close is left to
 * Base UI, which focuses the first control or rings the trigger. Pass only `finalFocus` to a Select
 * popup, which places focus itself (give it the trigger as `opener`). The returned object never
 * changes, so it is safe in effect dependencies.
 */
export function usePointerFocus(
  opener?: RefObject<HTMLElement | null>,
  popup?: RefObject<HTMLElement | null>,
) {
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
        initialFocus: (openType: InteractionType) => {
          recorded = document.activeElement instanceof HTMLElement ? document.activeElement : null
          return openType === 'keyboard' ? null : (popup?.current ?? null)
        },
        finalFocus: (closeType: InteractionType) => {
          if (closeType === 'keyboard') return true
          const focused = document.activeElement
          // The closing popup carries data-closed; focus anywhere else means another control took it.
          if (focused && focused !== document.body && !focused.closest('[data-closed]'))
            return false
          ;(opener?.current ?? recorded)?.focus({ focusVisible: false, preventScroll: true })
          return false
        },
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
