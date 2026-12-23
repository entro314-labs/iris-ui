'use client'

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { motion, useReducedMotion } from 'motion/react'
import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { stripKeyDown, useTabGroupLabel } from '@/lib/tab-strip'
import { cn, focusFromPointer } from '@/lib/utils'

type Appearance = 'filled' | 'flat'
/**
 * Where the selected tab sits among the tabs that show, and whether a panel is showing. `hidden` is
 * a selected tab inside a collapsed group: its panel shows with no card above it. Set after each
 * commit from the DOM.
 */
interface Shape {
  first: boolean
  last: boolean
  empty: boolean
  hidden: boolean
}

const ArcTabsContext = createContext<{
  active: string
  appearance: Appearance
  layoutId: string
  shape: Shape
  /** False until the selection first changes, so the panel that is there on mount does not enter. */
  interacted: boolean
}>({
  active: '',
  appearance: 'filled',
  layoutId: 'arc-tabs',
  shape: { first: true, last: false, empty: false, hidden: false },
  interacted: false,
})

/** The tabs of this strip only: tabs inside one of its panels belong to a nested set. */
function ownTabs(frame: HTMLElement) {
  return Array.from(frame.querySelectorAll<HTMLElement>('[role="tab"]')).filter((tab) => {
    const panel = tab.closest('[role="tabpanel"]')
    return !panel || !frame.contains(panel)
  })
}

export interface ArcTabsProps extends Omit<TabsPrimitive.Root.Props, 'style'> {
  /** Inline styles merge with the frame geometry; a style callback is not supported here. */
  style?: CSSProperties
  /**
   * `filled` gives every tab its own box. `flat` leaves unselected tabs as labels with a hairline
   * between neighbours.
   */
  appearance?: Appearance
  /** Outer radius of the frame in px. The tab and inner panel corners are concentric with it. */
  radius?: number
  /**
   * Space between the frame and the tabs in px. Tab radius is `radius - stripPadding`, panel
   * corners `radius - 2 × stripPadding`.
   */
  stripPadding?: number
  /**
   * Radius of the concave curve where the selected tab flares into the panel, in px. Defaults to
   * half the tab radius, kept between 6 and 12.
   */
  notch?: number
}

/**
 * Geometry as custom properties on the root: the frame radius, the strip padding, and the radii
 * derived from them (`inner radius = outer radius - padding`), so a tab, its notch and the panel
 * corners all share one centre.
 */
type Geometry = CSSProperties &
  Record<
    '--arc-radius' | '--arc-pad' | '--arc-tab-radius' | '--arc-panel-radius' | '--arc-notch',
    string
  >
function geometry(radius: number, stripPadding: number, notch: number | undefined): Geometry {
  const tabRadius = Math.max(0, radius - stripPadding)
  const panelRadius = Math.max(0, radius - stripPadding * 2)
  const curve = notch ?? Math.min(12, Math.max(6, tabRadius / 2))
  return {
    '--arc-radius': `${radius}px`,
    '--arc-pad': `${stripPadding}px`,
    '--arc-tab-radius': `${tabRadius}px`,
    '--arc-panel-radius': `${panelRadius}px`,
    '--arc-notch': `${curve}px`,
  }
}

export function ArcTabs({
  appearance = 'filled',
  radius = 16,
  stripPadding = 4,
  notch,
  value,
  defaultValue,
  onValueChange,
  className,
  style,
  ...props
}: ArcTabsProps) {
  const [internal, setInternal] = useState(defaultValue ?? '')
  const [interacted, setInteracted] = useState(false)
  const [shape, setShape] = useState<Shape>({
    first: true,
    last: false,
    empty: false,
    hidden: false,
  })
  const active = value ?? internal
  const layoutId = useId()
  const root = useRef<HTMLDivElement>(null)
  function handleChange(next: string, details: TabsPrimitive.Root.ChangeEventDetails) {
    setInteracted(true)
    if (value === undefined) setInternal(next)
    onValueChange?.(next, details)
  }
  // The panel squares the top corner under the selected tab and rounds the other; with nothing selected the strip closes.
  // Measured again when a tab is added, removed or collapsed (inert), so the corner follows a selected tab that becomes
  // first or last among the tabs that show.
  useLayoutEffect(() => {
    const frame = root.current
    const measure = () => {
      if (!frame) return
      const tabs = ownTabs(frame)
      const shown = tabs.filter((tab) => !tab.closest('[inert]'))
      const index = shown.findIndex((tab) => tab.dataset.value === active)
      const exists = tabs.some((tab) => tab.dataset.value === active)
      const next = {
        first: index === 0,
        last: index !== -1 && index === shown.length - 1,
        empty: !exists,
        hidden: exists && index === -1,
      }
      setShape((previous) =>
        previous.first === next.first &&
        previous.last === next.last &&
        previous.empty === next.empty &&
        previous.hidden === next.hidden
          ? previous
          : next,
      )
    }
    measure()
    const observer = new MutationObserver(measure)
    const list = frame?.querySelector('[role="tablist"]')
    if (list)
      observer.observe(list, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['inert'],
      })
    return () => observer.disconnect()
  }, [active])
  return (
    <ArcTabsContext.Provider value={{ active, appearance, layoutId, shape, interacted }}>
      <TabsPrimitive.Root
        {...props}
        ref={root}
        className={cn('relative isolate w-full', className)}
        style={{ ...geometry(radius, stripPadding, notch), ...style }}
        value={active}
        onValueChange={handleChange}
      />
    </ArcTabsContext.Provider>
  )
}

export function ArcTabsList({ className, onKeyDownCapture, ...props }: TabsPrimitive.List.Props) {
  const { shape } = useContext(ArcTabsContext)
  // The frame is the scroller, so the strip scrolls inside it and the notch tiles clip at its inner edge, never over
  // its border. Clipping is vertical too, so it keeps a notch of room below the tabs and hands it back as negative margin.
  return (
    <div
      className={cn(
        'relative z-1 -mb-(--arc-notch) scrollbar-none overflow-x-auto rounded-t-(--arc-radius) border border-b-0 border-line pb-(--arc-notch) [&::-webkit-scrollbar]:hidden',
        shape.empty && 'rounded-b-(--arc-radius) border-b',
      )}
    >
      <TabsPrimitive.List
        activateOnFocus
        {...props}
        onKeyDownCapture={(event) => {
          onKeyDownCapture?.(event)
          stripKeyDown(event, false)
        }}
        className={cn(
          'flex w-max min-w-full items-end gap-(--arc-notch) bg-hover p-(--arc-pad) pb-0',
          shape.empty && 'pb-(--arc-pad)',
          className,
        )}
      />
    </div>
  )
}

/**
 * One concave corner tile at the selected tab's bottom edge. A circle the size of the notch,
 * centred on the tile's outer top corner, is left clear so the strip shows through; the rest
 * continues the tab's fill with a hairline along the curve, which meets the tab's side border where
 * the tile starts. The tile is one pixel wider than the notch so it covers that border below the
 * junction, and reaches one pixel under the panel, like the tab, so the two never meet on an
 * anti-aliased edge.
 */
function notchTile(side: 'left' | 'right'): CSSProperties {
  const at = side === 'left' ? '0 0' : '100% 0'
  return {
    [side]: 'calc(-1px - var(--arc-notch))',
    width: 'calc(var(--arc-notch) + 1px)',
    background: `radial-gradient(circle at ${at}, transparent calc(var(--arc-notch) - 1px), var(--line) calc(var(--arc-notch) - 1px), var(--line) calc(var(--arc-notch) - 0.5px), var(--surface) calc(var(--arc-notch) + 0.5px))`,
  }
}

export function ArcTabsTrigger({
  className,
  children,
  value,
  onPointerDown,
  'aria-describedby': describedBy,
  ...props
}: TabsPrimitive.Tab.Props) {
  const { active, appearance, layoutId } = useContext(ArcTabsContext)
  const describedby = useTabGroupLabel(describedBy)
  const reduced = useReducedMotion()
  const card = reduced ? { duration: 0 } : motionTokens.spring.morph
  // Flat: a hairline centred in the gap before every tab but the first, dropped beside a tab that has a shape of its own
  // (hovered or selected). The gap is one notch wide, so a selected tab's flare fills it and never reaches a neighbour.
  const divider =
    "before:absolute before:inset-y-1/4 before:start-[calc(var(--arc-notch)/-2-0.5px)] before:w-px before:bg-line before:transition-opacity before:duration-fast before:content-[''] first:before:hidden hover:before:opacity-0 data-active:before:opacity-0 [:hover+&]:before:opacity-0 [[data-active]+&]:before:opacity-0"
  return (
    <TabsPrimitive.Tab
      {...props}
      value={value}
      data-value={value}
      aria-describedby={describedby}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        focusFromPointer(event)
      }}
      className={cn(
        'relative inline-flex min-h-control-sm flex-none cursor-pointer items-center justify-center gap-2 rounded-(--arc-tab-radius) border-0 px-3.5 text-(length:--text-sm) font-medium whitespace-nowrap text-ink-2 transition-[color,background-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:text-ink data-active:z-10 data-active:text-ink data-disabled:cursor-not-allowed data-disabled:opacity-50 motion-reduce:transition-none',
        appearance === 'filled' ? 'bg-hover-2' : cn('bg-transparent hover:bg-hover-2', divider),
        className,
      )}
    >
      {/* The selected tab's card glides between triggers. It reaches one pixel under the panel so the seam has no hairline. */}
      {active === value && (
        <motion.span
          className="absolute inset-x-0 top-0 -bottom-px rounded-t-(--arc-tab-radius) border border-b-0 border-line bg-surface"
          layoutId={`${layoutId}-card`}
          layoutDependency={active}
          transition={card}
          aria-hidden="true"
        >
          <motion.span
            layout
            transition={card}
            className="absolute bottom-0 h-[calc(var(--arc-notch)+1px)]"
            style={notchTile('left')}
          />
          <motion.span
            layout
            transition={card}
            className="absolute bottom-0 h-[calc(var(--arc-notch)+1px)]"
            style={notchTile('right')}
          />
        </motion.span>
      )}
      <span className="relative">{children}</span>
    </TabsPrimitive.Tab>
  )
}

export function ArcTabsContent({
  className,
  value,
  children,
  ...props
}: Omit<TabsPrimitive.Panel.Props, 'keepMounted'>) {
  const { shape, interacted } = useContext(ArcTabsContext)
  const reduced = useReducedMotion()
  // The frame stays put; only what is inside it rises in. Nothing enters on first mount.
  // With the selected tab hidden in a collapsed group, no card bridges the seam, so a hairline closes it.
  // The strip ends where the panel starts, so its tone runs on behind the panel's rounded top corners.
  return (
    <TabsPrimitive.Panel
      {...props}
      value={value}
      className={cn(
        "relative rounded-b-(--arc-radius) border border-t-0 border-line bg-surface p-4 text-sm leading-body text-ink-2 before:absolute before:inset-x-0 before:top-0 before:-z-1 before:h-(--arc-panel-radius) before:bg-hover before:content-[''] focus-visible:[--focus-outline-offset:-3px]",
        shape.first ? 'rounded-ss-none' : 'rounded-ss-(--arc-panel-radius)',
        shape.last ? 'rounded-se-none' : 'rounded-se-(--arc-panel-radius)',
        shape.hidden && 'border-t',
        className,
      )}
    >
      <motion.div
        initial={interacted ? { opacity: 0, y: reduced ? 0 : 6 } : false}
        animate={{
          opacity: 1,
          y: 0,
          transition: {
            opacity: {
              duration: motionTokens.duration.standard,
              ease: [...motionTokens.ease.enter],
            },
            y: motionTokens.spring.smooth,
          },
        }}
      >
        {children}
      </motion.div>
    </TabsPrimitive.Panel>
  )
}
