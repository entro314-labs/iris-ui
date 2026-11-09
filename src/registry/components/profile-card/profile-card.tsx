'use client'

import { Mail } from 'lucide-react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import type { HTMLAttributes, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedImage } from '@/lib/provider'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Button } from '@/registry/components/button/button'

export interface ProfileCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The person's full name. */
  name: string
  /** What they do, under the name, such as "Product lead". */
  role?: string
  /** Their handle, shown with an @ in the footer. */
  handle?: string
  /** Presence, shown as a word in the footer and a dot on the initials. */
  status?: 'online' | 'offline'
  /** A portrait that fills the picture. Without one the picture shows the person's initials. */
  photo?: string
  /** Label of the contact button; the button reads "<label> <name>" to assistive technology. */
  contactLabel?: string
  /** Called by the contact button. The button shows only when this is set. */
  onContact?: () => void
  /** Leans the card toward a mouse pointer with a moving glare. Touch and reduced motion never tilt. */
  tilt?: boolean
}

/** Largest lean in degrees, and how far the portrait slides against it in px. */
const ANGLE = 10
const SHIFT = 8
const { gentle } = motionTokens.spring
const follow = { stiffness: gentle.stiffness, damping: gentle.damping }
const statusWords = { online: 'Online', offline: 'Offline' } as const

/**
 * A person's card: a large picture, their name and role, handle and presence, and a contact button.
 * A mouse pointer leans the card toward it, with a glare and a faint foil that follow the pointer
 * and a shade on the far side; touch and reduced motion keep it flat.
 */
export function ProfileCard({
  name,
  role,
  handle,
  status,
  photo,
  contactLabel = 'Contact',
  onContact,
  tilt = true,
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: ProfileCardProps) {
  const reduced = useReducedMotion() ?? false
  const leans = tilt && !reduced
  // Pointer position over the card from -1 to 1, and how lit the card is from 0 to 1.
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const lit = useMotionValue(0)
  const x = useSpring(pointerX, follow)
  const y = useSpring(pointerY, follow)
  const light = useSpring(lit, follow)
  const rotateX = useTransform(y, (v) => v * ANGLE)
  const rotateY = useTransform(x, (v) => -v * ANGLE)
  const shiftX = useTransform(x, (v) => v * SHIFT)
  const shiftY = useTransform(y, (v) => v * SHIFT)
  const spotX = useTransform(x, (v) => `${(v + 1) * 50}%`)
  const spotY = useTransform(y, (v) => `${(v + 1) * 50}%`)
  const bandX = useTransform(x, (v) => `${50 + v * 30}%`)
  const bandY = useTransform(y, (v) => `${50 + v * 30}%`)
  const glareOpacity = useTransform(light, (v) => v * 0.9)
  const foilOpacity = useTransform(light, (v) => v * 0.5)
  const shadeOpacity = useTransform(
    [x, y, light],
    ([vx = 0, vy = 0, vl = 0]: number[]) => Math.min(1, Math.hypot(vx, vy)) * vl * 0.6,
  )
  const glare = useMotionTemplate`radial-gradient(farthest-corner circle at ${spotX} ${spotY}, var(--glare) 0%, transparent 55%)`
  const shade = useMotionTemplate`radial-gradient(farthest-corner circle at ${spotX} ${spotY}, transparent 35%, var(--scrim-soft) 100%)`

  const aim = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (!leans || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    pointerX.set(((event.clientX - rect.left) / rect.width) * 2 - 1)
    pointerY.set(((event.clientY - rect.top) / rect.height) * 2 - 1)
    lit.set(1)
  }
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event)
    pointerX.set(0)
    pointerY.set(0)
    lit.set(0)
  }

  return (
    <div
      {...props}
      className={cn(
        'w-80 max-w-full perspective-[1000px]',
        // The glare brightens in light and catches a soft ink sheen in dark.
        '[--glare:color-mix(in_oklab,var(--surface)_85%,transparent)] dark:[--glare:color-mix(in_oklab,var(--ink)_20%,transparent)]',
        className,
      )}
      onPointerMove={aim}
      onPointerLeave={rest}
    >
      <motion.div
        className="relative flex flex-col rounded-surface bg-surface p-2 text-ink shadow-card"
        style={leans ? { rotateX, rotateY } : undefined}
      >
        <div
          className={cn(
            'relative isolate overflow-hidden rounded-card bg-canvas',
            photo ? 'aspect-[4/5]' : 'aspect-[4/3]',
          )}
        >
          {photo ? (
            <motion.div
              className="absolute -inset-2"
              style={leans ? { x: shiftX, y: shiftY } : undefined}
            >
              <ProvidedImage
                src={photo}
                alt=""
                fill
                sizes="320px"
                draggable={false}
                className="object-cover select-none"
              />
            </motion.div>
          ) : (
            <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
              <Avatar name={name} size="xl" status={status} className="bg-surface" />
            </div>
          )}
          {leans ? (
            <motion.span
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_25%,color-mix(in_oklab,var(--series-1)_35%,transparent)_42%,color-mix(in_oklab,var(--series-2)_30%,transparent)_50%,color-mix(in_oklab,var(--series-3)_30%,transparent)_58%,transparent_75%)] [background-size:300%_300%] mix-blend-soft-light"
              style={{
                backgroundPositionX: bandX,
                backgroundPositionY: bandY,
                opacity: foilOpacity,
              }}
              aria-hidden="true"
            />
          ) : null}
        </div>
        <div className="px-3 pt-4 pb-1">
          <h3 className="m-0 text-heading leading-snug font-semibold tracking-body text-balance">
            {name}
          </h3>
          {role ? <p className="m-0 mt-0.5 text-sm leading-body text-ink-2">{role}</p> : null}
        </div>
        {handle || status || onContact ? (
          <div className="flex min-w-0 items-center gap-3 px-3 pt-3 pb-2">
            <div className="grid min-w-0 flex-1 gap-0.5 text-label-sm leading-body">
              {handle ? <span className="truncate font-medium">@{handle}</span> : null}
              {status ? (
                <span className="flex items-center gap-1.5 text-ink-2">
                  <span
                    className={cn(
                      'size-1.5 flex-none rounded-full',
                      status === 'online' ? 'bg-green' : 'bg-ink-3',
                    )}
                    aria-hidden="true"
                  />
                  {statusWords[status]}
                </span>
              ) : null}
            </div>
            {onContact ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={onContact}
                aria-label={`${contactLabel} ${name}`}
              >
                <Mail size={16} strokeWidth={1.75} aria-hidden="true" />
                {contactLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
        {leans ? (
          <>
            <motion.span
              className="pointer-events-none absolute inset-0 rounded-[inherit]"
              style={{ background: shade, opacity: shadeOpacity }}
              aria-hidden="true"
            />
            <motion.span
              className="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-overlay dark:mix-blend-screen"
              style={{ background: glare, opacity: glareOpacity }}
              aria-hidden="true"
            />
          </>
        ) : null}
      </motion.div>
    </div>
  )
}

export default ProfileCard
