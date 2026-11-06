import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export type ScrollFadeProps = ComponentProps<'div'> & {
  /** Which way the content scrolls. */
  orientation?: 'vertical' | 'horizontal'
}

/**
 * A scroll container whose edges fade where there is more to see: the far edge fades until the end
 * is reached, the near edge fades in once you scroll away from the start. Pure CSS, driven by a
 * scroll timeline, so it costs no script and no listeners; browsers without scroll-driven
 * animations show the far-edge fade only. For custom scrollbars as well, use ScrollArea.
 */
export function ScrollFade({ orientation = 'vertical', className, ...props }: ScrollFadeProps) {
  return (
    <div
      data-orientation={orientation}
      className={cn(
        orientation === 'vertical'
          ? 'overflow-y-auto scroll-fade-y'
          : 'overflow-x-auto scroll-fade-x',
        className,
      )}
      {...props}
    />
  )
}

export default ScrollFade
