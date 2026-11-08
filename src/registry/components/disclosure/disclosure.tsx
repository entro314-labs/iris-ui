'use client'

import { ChevronDown } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { createContext, useContext, useId, useState } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { contentMotion, contentStill, panelMotion, panelStill } from '@/lib/collapse-motion'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface DisclosureProps {
  children: ReactNode
  /** Open at first (uncontrolled). */
  defaultOpen?: boolean
  /** Open state (controlled). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Keeps the panel shut and the trigger out of use. */
  disabled?: boolean
  className?: string
}

export interface DisclosureTriggerProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onClick' | 'type' | 'disabled'
> {
  children: ReactNode
}

export interface DisclosurePanelProps {
  children: ReactNode
  className?: string
}

interface DisclosureState {
  open: boolean
  toggle: () => void
  disabled: boolean
  triggerId: string
  panelId: string
}

const DisclosureContext = createContext<DisclosureState | null>(null)

function useDisclosure(part: string) {
  const state = useContext(DisclosureContext)
  if (!state) throw new Error(`${part} must be inside a Disclosure`)
  return state
}

/**
 * One section that shows and hides, with its trigger and panel placed anywhere inside it: a "Show
 * details" link under a summary, a card header, a settings row. For a stack of sections that close
 * each other, use `Accordion`.
 */
export function Disclosure({
  children,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  disabled = false,
  className,
}: DisclosureProps) {
  const uid = useId()
  const [inner, setInner] = useState(defaultOpen)
  const open = !disabled && (openProp ?? inner)
  const toggle = () => {
    if (disabled) return
    if (openProp === undefined) setInner(!open)
    onOpenChange?.(!open)
  }
  return (
    <DisclosureContext.Provider
      value={{ open, toggle, disabled, triggerId: `${uid}-trigger`, panelId: `${uid}-panel` }}
    >
      <div data-open={open ? '' : undefined} className={cn('min-w-0', className)}>
        {children}
      </div>
    </DisclosureContext.Provider>
  )
}

/** The button that opens and closes the panel. Put a `DisclosureIndicator` in it for a chevron. */
export function DisclosureTrigger({ children, className, ...props }: DisclosureTriggerProps) {
  const { open, toggle, disabled, triggerId, panelId } = useDisclosure('DisclosureTrigger')
  return (
    <button
      {...props}
      id={triggerId}
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        'group/disclosure inline-flex cursor-pointer items-center gap-1.5 rounded-control border-0 bg-transparent p-0 text-left text-sm leading-body font-medium text-ink transition-[color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:text-ink-2 disabled:cursor-not-allowed disabled:text-ink-3 motion-reduce:transition-none',
        className,
      )}
    >
      {children}
    </button>
  )
}

/** A chevron that turns with the panel's state. */
export function DisclosureIndicator({ className }: { className?: string }) {
  const { open } = useDisclosure('DisclosureIndicator')
  const reduced = useReducedMotion()
  return (
    <motion.span
      className={cn('inline-flex flex-none text-ink-3', className)}
      initial={false}
      animate={{ rotate: open ? 180 : 0 }}
      transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
      aria-hidden="true"
    >
      <ChevronDown size={16} strokeWidth={1.75} />
    </motion.span>
  )
}

/**
 * The content that shows and hides. Its height follows the content on a spring, and a closed panel
 * leaves the accessibility tree once it has collapsed.
 */
export function DisclosurePanel({ children, className }: DisclosurePanelProps) {
  const { open, triggerId, panelId } = useDisclosure('DisclosurePanel')
  const reduced = useReducedMotion()
  return (
    <motion.div
      id={panelId}
      role="region"
      aria-labelledby={triggerId}
      className="overflow-hidden"
      initial={false}
      animate={open ? 'open' : 'closed'}
      variants={reduced ? panelStill : panelMotion}
    >
      <motion.div
        className={cn('text-sm leading-body wrap-anywhere text-ink-2', className)}
        variants={reduced ? contentStill : contentMotion}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

export default Disclosure
