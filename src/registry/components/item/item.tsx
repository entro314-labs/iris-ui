import { createContext, createElement, useContext, useId } from 'react'
import type { AnchorHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export type ItemVariant = 'plain' | 'outline' | 'muted'
export type ItemSize = 'sm' | 'md'

export interface ItemProps extends HTMLAttributes<HTMLElement> {
  variant?: ItemVariant
  size?: ItemSize
  /** Makes the whole row a link; buttons inside keep their own presses above it. */
  href?: string
  target?: AnchorHTMLAttributes<HTMLAnchorElement>['target']
  rel?: string
  /** The element rendered when there is no `href`; `li` inside an `ItemGroup`. */
  as?: 'div' | 'li' | 'article'
  children?: ReactNode
}

const variants: Record<ItemVariant, string> = {
  plain: 'border-transparent',
  outline: 'border-line bg-surface',
  muted: 'border-transparent bg-inset',
}
const sizes: Record<ItemSize, string> = { sm: 'gap-3 px-3 py-2.5', md: 'gap-4 px-4 py-3.5' }

/** The row link is named by the row's title, so it reads as the record it opens. */
const TitleId = createContext<string | undefined>(undefined)

/**
 * In a linked row, every part (media, content, header, actions, footer) lets a press through to the
 * stretched link, a badge or pill positioned above it included, and only real controls inside them
 * take it back, so the whole row opens the record except its own buttons, links and fields.
 */
const passThrough =
  'group-data-link/item:pointer-events-none group-data-link/item:[&_:is(a,button,input,select,textarea,summary,label,[tabindex],[role=button],[role=checkbox],[role=switch],[role=menuitem])]:pointer-events-auto'

/**
 * A row in a list of things: media, a title and description, and actions, with optional header and
 * footer rows. With `href` the whole row is a link.
 */
export function Item({
  variant = 'plain',
  size = 'md',
  href,
  target,
  rel,
  as = 'div',
  className,
  children,
  ...props
}: ItemProps) {
  const titleId = useId()
  const classes = cn(
    'group/item relative flex min-w-0 flex-wrap items-center rounded-card border text-sm text-ink transition-[background-color,border-color] duration-fast ease-standard motion-reduce:transition-none',
    variants[variant],
    sizes[size],
    href && 'cursor-pointer hover:bg-hover',
    className,
  )
  if (!href) return createElement(as, { ...props, className: classes }, children)
  // data-link lets the media, actions and footer hand presses through to the link.
  // The row keeps its own element (a list item inside ItemGroup), and the link covers it through a
  // stretched anchor, so buttons inside stay valid and keep their presses above it.
  return (
    <TitleId.Provider value={titleId}>
      {createElement(
        as,
        { ...props, className: classes, 'data-link': '' },
        <>
          {/* The keyboard focus outline is the link's own, drawn around the whole row. */}
          <ProvidedLink
            href={href}
            target={target}
            rel={rel ?? (target === '_blank' ? 'noreferrer' : undefined)}
            aria-labelledby={titleId}
            className="absolute inset-0 z-0 rounded-[inherit]"
          />
          {children}
        </>,
      )}
    </TitleId.Provider>
  )
}

/** An icon, avatar or image at the start of the row. */
export function ItemMedia({
  variant = 'plain',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { variant?: 'plain' | 'icon' | 'image' }) {
  return (
    <div
      {...props}
      className={cn(
        'relative flex flex-none items-center justify-center self-start',
        passThrough,
        variant === 'icon' &&
          'size-9 rounded-control bg-surface text-ink-2 shadow-btn [&_svg]:size-4',
        variant === 'image' &&
          'size-10 overflow-hidden rounded-control [&_img]:size-full [&_img]:object-cover',
        className,
      )}
    />
  )
}

/** The title and description, taking the free space. */
export function ItemContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn('grid min-w-0 flex-1 gap-0.5', passThrough, className)} />
}

export function ItemTitle({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const titleId = useContext(TitleId)
  return (
    <div
      id={titleId}
      {...props}
      className={cn(
        'flex min-w-0 items-center gap-2 leading-body font-medium text-ink [&>span]:truncate',
        className,
      )}
    />
  )
}

export interface ItemDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  /** Lines shown before the text ends in an ellipsis; `false` shows all of it. */
  lines?: number | false
}

export function ItemDescription({ lines = 2, className, style, ...props }: ItemDescriptionProps) {
  return (
    <p
      {...props}
      className={cn(
        'm-0 text-label leading-body text-pretty text-ink-2',
        lines === 2 ? 'line-clamp-2' : lines !== false && 'line-clamp-(--item-lines)',
        className,
      )}
      style={
        lines === false || lines === 2
          ? style
          : ({ '--item-lines': lines, ...style } as CSSProperties)
      }
    />
  )
}

/** Buttons and menus at the end of the row; they sit above a row link and keep their presses. */
export function ItemActions({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn('relative z-1 flex flex-none items-center gap-2', passThrough, className)}
    />
  )
}

/** A full-width row above the content, such as a type and a status. */
export function ItemHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex basis-full items-center justify-between gap-2 text-xs text-ink-2',
        passThrough,
        className,
      )}
    />
  )
}

/** A full-width row under the content, such as people and progress. */
export function ItemFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'relative z-1 flex basis-full items-center justify-between gap-2',
        passThrough,
        className,
      )}
    />
  )
}

/** A list of items with hairlines between plain rows, or a gap between outlined ones. */
export function ItemGroup({
  className,
  divided = false,
  ...props
}: HTMLAttributes<HTMLUListElement> & { divided?: boolean }) {
  return (
    <ul
      {...props}
      className={cn(
        'm-0 grid list-none p-0',
        divided ? '[&>li+li]:border-t [&>li+li]:border-t-line-soft' : 'gap-2',
        className,
      )}
    />
  )
}

export default Item
