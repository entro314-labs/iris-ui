'use client'

import { Ellipsis, Link, Share } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'

import { DropdownMenu } from '@/registry/components/dropdown-menu/dropdown-menu'
import type { DropdownMenuProps } from '@/registry/components/dropdown-menu/dropdown-menu'
import Toast from '@/registry/components/toast/toast'

/**
 * Other button attributes, handlers and `ref` go to the trigger, so `Tooltip` and other Base UI
 * triggers can wrap it.
 */
export interface ShareMenuProps extends Omit<
  DropdownMenuProps,
  'label' | 'items' | 'icon' | 'iconOnly' | 'title'
> {
  /** Title passed to the system share sheet. */
  title: string
  /** The address to share. A relative address is resolved against the current page. */
  url: string
  /** Accessible name of the trigger. */
  label?: string
}

const subscribeNever = () => () => {}
const canShare = () => typeof navigator.share === 'function'

const openTab = (address: string) => window.open(address, '_blank', 'noopener,noreferrer')

/** Resolved when chosen, not while rendering, so the server and the first client render agree. */
const absolute = (url: string) => new URL(url, window.location.href).toString()

function XMark() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m22.991 23-8.533-12.612L22.42 1h-2.77l-6.422 7.575L8.105 1H1.123l8.225 12.158L1 23h2.77l6.81-8.03L16.015 23H23zM7.193 2.769l12.49 18.462h-2.76L4.43 2.769z"
        fill="currentColor"
      />
    </svg>
  )
}

function LinkedInMark() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.274 0H1.728C.692 0 0 .685 0 1.715v20.569C0 23.316.864 24 1.727 24h20.546C23.31 24 24 23.315 24 22.285V1.716C24.001.684 23.31 0 22.274 0M7.08 20.4H3.454V8.915h3.625zM5.352 7.371c-1.209 0-2.07-.856-2.07-2.056s.863-2.059 2.07-2.059c1.21 0 2.073.859 2.073 2.059S6.388 7.37 5.352 7.37M20.548 20.4h-3.626v-5.485c0-1.371 0-3.087-1.9-3.087-1.898 0-2.073 1.372-2.073 2.916V20.4H9.325V8.915h3.454v1.541c.69-1.2 2.073-1.885 3.453-1.885 3.627 0 4.316 2.4 4.316 5.485z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * A share button whose menu copies the link, posts it to X or LinkedIn, or, where the device has
 * one, opens the system share sheet.
 */
export function ShareMenu({ title, url, label = 'Share', ...triggerProps }: ShareMenuProps) {
  const [copied, setCopied] = useState(false)
  const native = useSyncExternalStore(subscribeNever, canShare, () => false)

  const copy = async () => {
    const link = absolute(url)
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // Without clipboard access (an insecure page, a denied permission) the link is offered to copy by hand.
      window.prompt('Copy this link', link)
    }
  }
  const encoded = () => encodeURIComponent(absolute(url))

  return (
    <>
      <DropdownMenu
        {...triggerProps}
        label={label}
        iconOnly
        icon={<Share size={16} strokeWidth={1.75} />}
        items={[
          {
            label: 'Copy link',
            icon: <Link size={16} strokeWidth={1.75} />,
            onSelect: () => {
              void copy()
            },
          },
          {
            label: 'Share on X',
            icon: <XMark />,
            onSelect: () => openTab(`https://x.com/intent/post?url=${encoded()}`),
          },
          {
            label: 'Share on LinkedIn',
            icon: <LinkedInMark />,
            onSelect: () =>
              openTab(`https://www.linkedin.com/sharing/share-offsite/?url=${encoded()}`),
          },
          ...(native
            ? [
                {
                  label: 'Other app',
                  icon: <Ellipsis size={16} strokeWidth={1.75} />,
                  onSelect: () => {
                    navigator.share({ title, url: absolute(url) }).catch((err: unknown) => {
                      // Closing the sheet is a choice, not a failure; anything else falls back to copying the link.
                      if (err instanceof DOMException && err.name === 'AbortError') return
                      void copy()
                    })
                  },
                },
              ]
            : []),
        ]}
      />
      <div className="pointer-events-none fixed right-4 bottom-4 z-70 flex justify-end *:pointer-events-auto">
        <Toast title="Link copied" description={title} open={copied} onOpenChange={setCopied} />
      </div>
    </>
  )
}

export default ShareMenu
