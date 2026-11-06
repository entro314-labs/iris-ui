'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import { useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'

import { photo } from '@/lib/media'
import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedImage, ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export interface PhotoPrint {
  src: string
  /** Describes the picture. Required: the prints are content, not decoration. */
  alt: string
  /** Intrinsic size of the image, which sets the print's proportions. */
  width: number
  height: number
  /** A short line under the picture, on the paper. */
  caption?: string
  /** Turns the print into a link, which also lets keyboard focus straighten it. */
  href?: string
}

export interface PhotoPrintsProps {
  /** Two or three read best. */
  photos?: PhotoPrint[]
  /** Width of each picture inside its frame, in px. */
  size?: number
  /** Names the group for assistive technology, such as "Photos of the room". */
  label?: string
  className?: string
}

/** Each print leans a little, alternating sides, so the set reads as paper laid down by hand. */
const TILTS = [-3, 2, -1.5, 2.5]
const subscribeHydration = () => () => {}
/**
 * Matches the delay of the stylesheet fallback: scripts that arrive later find the prints settled
 * and leave them.
 */
const FALLBACK_MS = 2400
const lateBoot = typeof window !== 'undefined' && performance.now() > FALLBACK_MS
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
/**
 * Server rendered prints start hidden; if scripts are late, the stylesheet settles them after 2.4s.
 * Dropped on hydration.
 */
const PENDING = 'animate-photo-prints-settle motion-reduce:animate-none'

const defaultPhotos: PhotoPrint[] = [
  { ...photo('pangrati-room'), caption: 'Pangrati, 14 m²' },
  { ...photo('kypseli-floor-plan'), caption: 'Kypseli, floor plan' },
]

/**
 * Two or three pictures laid out as prints on a desk: each in a paper frame, leaning slightly,
 * alternating sides. They settle in from below the first time they scroll into view and straighten
 * a little on hover, or on focus when a print is a link. With reduced motion they rest at their
 * tilt. Images render through the IrisProvider image.
 */
export function PhotoPrints({
  photos = defaultPhotos,
  size = 180,
  label,
  className,
}: PhotoPrintsProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const reduced = useReducedMotion()
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const [serverRendered] = useState(!hydrated)
  const [active, setActive] = useState<number | null>(null)
  /** After the first hover or focus, prints move on a spring instead of the staggered entrance. */
  const [touched, setTouched] = useState(false)
  const lift = (index: number) => {
    setTouched(true)
    setActive(index)
  }
  const drop = (index: number) => setActive((current) => (current === index ? null : current))
  const still = (hydrated && reduced) || (hydrated && serverRendered && lateBoot)
  const shown = still || inView

  return (
    <div
      ref={ref}
      role={label ? 'group' : undefined}
      aria-label={label}
      className={cn('flex flex-wrap items-end justify-center gap-5 py-2', className)}
    >
      {photos.map((print, index) => {
        const tilt = TILTS[index % TILTS.length] ?? 0
        /** The rest tilt, for the reduced-motion rule and the late-script fallback. */
        const tiltStyle: CSSProperties & { '--print-tilt': string } = {
          '--print-tilt': `${tilt}deg`,
        }
        const lifted = active === index && !still
        const picture = (
          <span
            className="relative block overflow-hidden rounded-chip bg-inset"
            style={{ width: size, aspectRatio: `${print.width} / ${print.height}` }}
          >
            <ProvidedImage
              src={print.src}
              alt={print.alt}
              fill
              sizes={`${size}px`}
              className="object-cover"
            />
          </span>
        )
        return (
          <motion.figure
            key={`${print.src}-${index}`}
            className={cn(
              'm-0 rounded-card border border-line bg-surface p-2 shadow-card',
              'motion-reduce:[transform:rotate(var(--print-tilt))]! motion-reduce:opacity-100!',
              !hydrated && PENDING,
            )}
            style={tiltStyle}
            initial={false}
            animate={
              !shown
                ? { opacity: 0, y: 20, rotate: tilt * 1.6 }
                : lifted
                  ? { opacity: 1, y: -4, rotate: tilt / 3 }
                  : { opacity: 1, y: 0, rotate: tilt }
            }
            transition={
              still
                ? { duration: 0 }
                : touched
                  ? motionTokens.spring.smooth
                  : { duration: 0.6, delay: inView ? 0.1 + index * 0.1 : 0, ease: standard }
            }
            onPointerEnter={() => lift(index)}
            onPointerLeave={() => drop(index)}
            onFocus={() => lift(index)}
            onBlur={() => drop(index)}
          >
            {print.href ? (
              <ProvidedLink href={print.href} className="block rounded-chip">
                {picture}
              </ProvidedLink>
            ) : (
              picture
            )}
            {print.caption && (
              <figcaption
                className="px-1 pt-2 pb-0.5 text-xs leading-body text-ink-2"
                style={{ maxWidth: size }}
              >
                {print.caption}
              </figcaption>
            )}
          </motion.figure>
        )
      })}
    </div>
  )
}

export default PhotoPrints
