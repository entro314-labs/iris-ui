'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Children, isValidElement, useId, useState } from 'react'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { TabGroupLabelProvider } from '@/lib/tab-strip'
import { cn } from '@/lib/utils'
import { useTabsStrip } from '@/registry/components/tabs/tabs'

/*
 * Groups and sections inside a tab strip. A group is a labelled chip followed by its tabs, which
 * collapse behind the chip; a section is a label and a hairline. TabsGroup and TabsSection go in a
 * TabsList, ArcTabsGroup in an ArcTabsList. The lists already walk the arrow keys over chips and
 * tabs alike and describe each tab by its group's label (see lib/tab-strip).
 */

export type TabGroupColor = 'accent' | 'green' | 'orange' | 'red'

type GroupVars = CSSProperties & Record<'--group' | '--group-tint', string>
/** The group colour and its tint as custom properties on the group. */
function groupColorStyle(color: TabGroupColor): GroupVars {
  return { '--group': `var(--${color})`, '--group-tint': `var(--${color}-tint)` }
}

/**
 * The chip paints with `--chip-bg` and `--chip-fg`, which the group sets. It goes solid while the
 * group is collapsed with the selected tab inside it.
 */
const chipHoldsSelection =
  'data-[collapsed=true]:has-data-active:[--chip-bg:var(--group)] data-[collapsed=true]:has-data-active:[--chip-fg:var(--on-accent)]'

export interface CollapsibleProps {
  /** Controlled collapsed state. */
  collapsed?: boolean
  /** Initial collapsed state when uncontrolled. */
  defaultCollapsed?: boolean
  /** Called when the chip is pressed. */
  onCollapsedChange?: (collapsed: boolean) => void
}

function useCollapsed({
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
}: CollapsibleProps): [boolean, () => void] {
  const [internal, setInternal] = useState(defaultCollapsed)
  const value = collapsed ?? internal
  function toggle() {
    if (collapsed === undefined) setInternal(!value)
    onCollapsedChange?.(!value)
  }
  return [value, toggle]
}

/** The collapsed chip's count: the group's direct children, one tab each. */
const tabCount = (children: ReactNode) => Children.toArray(children).filter(isValidElement).length

interface ChipProps extends ComponentPropsWithoutRef<'button'> {
  label: string
  /** Id for the label text, which the group's tabs point at with `aria-describedby`. */
  labelId: string
  count: number
  collapsed: boolean
  onToggle: () => void
}

/**
 * The group's label as a button that collapses and expands its tabs. It is reached with the arrow
 * keys like a tab, not with Tab, so the strip keeps a single tab stop.
 */
function Chip({ label, labelId, count, collapsed, onToggle, className, ...props }: ChipProps) {
  return (
    <button
      type="button"
      {...props}
      tabIndex={-1}
      data-tab-chip=""
      aria-expanded={!collapsed}
      aria-label={`${label}, ${count} ${count === 1 ? 'tab' : 'tabs'}`}
      onClick={onToggle}
      className={cn(
        "inline-flex h-6 flex-none cursor-pointer items-center gap-1.5 rounded-button border-0 bg-(--chip-bg) pr-2.5 pl-2 text-(length:--text-xs) font-medium whitespace-nowrap text-(--chip-fg) transition-[color,background-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] before:size-1.5 before:flex-none before:rounded-full before:bg-current before:content-[''] hover:bg-[color-mix(in_oklch,var(--group)_14%,var(--chip-bg))] motion-reduce:transition-none",
        className,
      )}
    >
      <span id={labelId}>{label}</span>
      {collapsed && (
        <span className="tabular-nums opacity-70" aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  )
}

interface GroupTabsProps extends ComponentPropsWithoutRef<typeof motion.div> {
  collapsed: boolean
  /** `y` for a vertical strip, where the tabs collapse in height. */
  axis?: 'x' | 'y'
}

/**
 * The tabs of a group. Collapsed, they shrink to nothing and go inert, so they leave the arrow
 * order and the accessibility tree while the strip closes the gap. The box is clipped only while it
 * moves: at rest a tab's shadow or its flare into the panel must reach past it.
 */
function GroupTabs({ collapsed, axis = 'x', className, style, ...props }: GroupTabsProps) {
  const reduced = useReducedMotion()
  const [moving, setMoving] = useState(false)
  const size = axis === 'x' ? 'width' : 'height'
  return (
    <motion.div
      {...props}
      inert={collapsed}
      initial={false}
      animate={
        axis === 'x'
          ? { width: collapsed ? 0 : 'auto', opacity: collapsed ? 0 : 1 }
          : { height: collapsed ? 0 : 'auto', opacity: collapsed ? 0 : 1 }
      }
      transition={
        reduced
          ? { duration: 0 }
          : {
              [size]: motionTokens.spring.smooth,
              opacity: { duration: motionTokens.duration.fast },
            }
      }
      onAnimationStart={() => setMoving(true)}
      onAnimationComplete={() => setMoving(false)}
      className={cn(
        'flex flex-none items-center',
        axis === 'y' && 'flex-col items-stretch',
        className,
      )}
      style={{ ...style, overflow: moving || collapsed ? 'clip' : 'visible' }}
    />
  )
}

export interface TabsGroupProps extends CollapsibleProps, ComponentPropsWithoutRef<'div'> {
  /** The group's name, shown on its chip and read as the description of each tab in it. */
  label: string
  /** Colour of the chip and, for pill tabs, the tray behind the group. */
  color?: TabGroupColor
}

/**
 * A named, collapsible run of tabs inside a TabsList. Pill tabs get a tinted tray of their own
 * inside the list's tray, a step shorter so the two trays stay concentric; underline tabs get the
 * chip alone. Collapsing the group that holds the selected tab keeps its panel showing and turns
 * the chip solid.
 */
export function TabsGroup({
  label,
  color = 'accent',
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  className,
  style,
  children,
  ...props
}: TabsGroupProps) {
  const { variant, vertical } = useTabsStrip()
  const [isCollapsed, toggle] = useCollapsed({ collapsed, defaultCollapsed, onCollapsedChange })
  const labelId = useId()
  const count = tabCount(children)
  const pill = variant === 'pill'
  return (
    <div
      role="presentation"
      {...props}
      data-collapsed={isCollapsed}
      style={{ ...groupColorStyle(color), ...style }}
      className={cn(
        'flex flex-none items-center [--chip-fg:var(--group)]',
        chipHoldsSelection,
        vertical && 'flex-col items-stretch',
        pill
          ? // The tray: the chip sits on the tint, so it only paints when it holds the selection.
            cn(
              'bg-(--group-tint) p-0.5 [--chip-bg:transparent]',
              // Concentric with the list's tray: half a tab plus this padding.
              vertical ? 'rounded-[calc(var(--spacing-control-sm)/2+2px)]' : 'rounded-button',
            )
          : '[--chip-bg:var(--group-tint)]',
        className,
      )}
    >
      <Chip
        label={label}
        labelId={labelId}
        count={count}
        collapsed={isCollapsed}
        onToggle={toggle}
        className={cn(
          pill && !vertical && 'h-7',
          vertical && 'h-control-sm justify-start rounded-button px-3.5',
        )}
      />
      <GroupTabs
        collapsed={isCollapsed}
        axis={vertical ? 'y' : 'x'}
        className={cn(
          vertical
            ? cn('pt-0.5', pill ? 'gap-1' : 'gap-0.5')
            : pill
              ? 'gap-0.5 pl-0.5 **:data-orientation:min-h-7 **:data-orientation:min-w-0'
              : 'gap-4 pl-2',
        )}
      >
        <TabGroupLabelProvider value={labelId}>{children}</TabGroupLabelProvider>
      </GroupTabs>
    </div>
  )
}

export interface TabsSectionProps extends ComponentPropsWithoutRef<'div'> {
  /** The section's name, set before its tabs and read as the description of each. */
  label: string
}

/**
 * A labelled run of tabs inside a TabsList, divided from the next section by a hairline. Nothing
 * collapses: use it to name what a few tabs have in common.
 */
export function TabsSection({ label, className, children, ...props }: TabsSectionProps) {
  const { variant, vertical } = useTabsStrip()
  const labelId = useId()
  const pill = variant === 'pill'
  return (
    <div
      role="presentation"
      {...props}
      className={cn(
        'flex flex-none items-center',
        vertical
          ? 'flex-col items-stretch gap-1 [&+&]:mt-1 [&+&]:border-t [&+&]:border-line-strong [&+&]:pt-2'
          : cn(
              '[&+&]:border-l [&+&]:border-line-strong',
              pill ? 'gap-1 [&+&]:ml-0.5 [&+&]:pl-1.5' : 'gap-4 [&+&]:pl-4',
            ),
        className,
      )}
    >
      <span
        id={labelId}
        aria-hidden="true"
        className={cn(
          'text-(length:--text-xs) font-medium tracking-wide whitespace-nowrap text-ink-3 uppercase',
          vertical ? 'px-4 pt-1.5 pb-0.5' : pill ? 'pr-1.5 pl-2.5' : 'pl-0.5',
        )}
      >
        {label}
      </span>
      <TabGroupLabelProvider value={labelId}>{children}</TabGroupLabelProvider>
    </div>
  )
}

export interface ArcTabsGroupProps extends CollapsibleProps, ComponentPropsWithoutRef<'div'> {
  /** The group's name, shown on its chip and read as the description of each tab in it. */
  label: string
  /** Colour of the chip and of the rail along the seam under the group's tabs. */
  color?: TabGroupColor
}

/**
 * A named, collapsible run of tabs inside an ArcTabsList, with a rail in the group colour along the
 * seam under them; the selected tab's card sits over the rail. Collapsing the group that holds the
 * selected tab keeps its panel showing under a hairline and turns the chip solid.
 */
export function ArcTabsGroup({
  label,
  color = 'accent',
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  className,
  style,
  children,
  ...props
}: ArcTabsGroupProps) {
  const [isCollapsed, toggle] = useCollapsed({ collapsed, defaultCollapsed, onCollapsedChange })
  const labelId = useId()
  const count = tabCount(children)
  return (
    <div
      role="presentation"
      {...props}
      data-collapsed={isCollapsed}
      style={{ ...groupColorStyle(color), ...style }}
      className={cn(
        "relative flex flex-none items-center self-stretch px-1 [--chip-bg:var(--group-tint)] [--chip-fg:var(--group)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-t-full after:bg-(--group) after:content-['']",
        chipHoldsSelection,
        className,
      )}
    >
      <Chip
        label={label}
        labelId={labelId}
        count={count}
        collapsed={isCollapsed}
        onToggle={toggle}
      />
      <GroupTabs
        collapsed={isCollapsed}
        className="h-full items-end gap-(--arc-notch) pl-(--arc-notch)"
      >
        <TabGroupLabelProvider value={labelId}>{children}</TabGroupLabelProvider>
      </GroupTabs>
    </div>
  )
}
