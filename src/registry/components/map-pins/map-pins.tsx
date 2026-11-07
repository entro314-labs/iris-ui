'use client'

import { Search } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface MapPin {
  id: string
  lat: number
  lng: number
  /** The text on the pin, such as a price. */
  label: string
  /** What the pin is, for its accessible name, such as the listing title. */
  title?: string
}

export interface MapBounds {
  north: number
  south: number
  east: number
  west: number
}

export interface MapPinsProps {
  pins: MapPin[]
  /** The map itself: your provider's map, an image or a plain drawing. Pins sit on top of it. */
  children?: ReactNode
  /**
   * Places a coordinate in the container, in pixels. Pass your map's own projection; without one,
   * `bounds` are spread flat across the container.
   */
  project?: (
    lat: number,
    lng: number,
    size: { width: number; height: number },
  ) => { x: number; y: number }
  /** The area the container shows, for the flat projection. */
  bounds?: MapBounds
  /** The pin shared with a list, such as the row under the pointer. */
  activeId?: string | null
  onActiveChange?: (id: string | null) => void
  onPinSelect?: (id: string) => void
  /** Called with the ids in a cluster when it is chosen, so the map can zoom to them. */
  onClusterSelect?: (ids: string[]) => void
  /** Shows a "Search this area" button, as after the map moved. */
  onSearchArea?: () => void
  /** Pins closer than this many pixels join one cluster. */
  clusterRadius?: number
  label: string
  /** Height of the map in pixels. */
  height?: number
  className?: string
}

interface Placed {
  ids: string[]
  pins: MapPin[]
  x: number
  y: number
}

/** A flat projection: the bounds stretched over the container. */
function flat(bounds: MapBounds) {
  return (lat: number, lng: number, size: { width: number; height: number }) => ({
    x: ((lng - bounds.west) / (bounds.east - bounds.west)) * size.width,
    y: ((bounds.north - lat) / (bounds.north - bounds.south)) * size.height,
  })
}

/**
 * Groups projected pins: each pin joins the first cluster whose centre is within `radius`, and the
 * centre moves to the average of its members.
 */
export function clusterPins(
  points: Array<{ pin: MapPin; x: number; y: number }>,
  radius: number,
): Placed[] {
  const clusters: Placed[] = []
  for (const point of points) {
    const near = clusters.find(
      (cluster) => Math.hypot(cluster.x - point.x, cluster.y - point.y) < radius,
    )
    if (near) {
      const count = near.pins.length
      near.x = (near.x * count + point.x) / (count + 1)
      near.y = (near.y * count + point.y) / (count + 1)
      near.pins.push(point.pin)
      near.ids.push(point.pin.id)
    } else clusters.push({ ids: [point.pin.id], pins: [point.pin], x: point.x, y: point.y })
  }
  return clusters
}

const defaultBounds: MapBounds = { north: 1, south: 0, east: 1, west: 0 }

/**
 * Price pins over any map. Pins that crowd together join a cluster with a count; the pin shared
 * with a list lifts and darkens so the two stay in step. A "Search this area" button can sit on top
 * after the map moves. The map itself is yours: pass it as children with its projection.
 */
export function MapPins({
  pins,
  children,
  project,
  bounds = defaultBounds,
  activeId,
  onActiveChange,
  onPinSelect,
  onClusterSelect,
  onSearchArea,
  clusterRadius = 44,
  label,
  height = 420,
  className,
}: MapPinsProps) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const node = box.current
    if (!node) return
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const place = project ?? flat(bounds)
  const points = size.width ? pins.map((pin) => ({ pin, ...place(pin.lat, pin.lng, size) })) : []
  // The active pin never hides inside a cluster.
  const clusters = clusterPins(
    points.filter((point) => point.pin.id !== activeId),
    clusterRadius,
  )
  const active = points.find((point) => point.pin.id === activeId)
  if (active) clusters.push({ ids: [active.pin.id], pins: [active.pin], x: active.x, y: active.y })

  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      className={cn(
        'relative isolate min-w-0 overflow-hidden rounded-card bg-inset shadow-card',
        className,
      )}
      style={{ height }}
    >
      <div className="absolute inset-0 -z-1">{children}</div>
      {clusters.map((cluster) => {
        const single = cluster.pins.length === 1 ? cluster.pins[0] : undefined
        const isActive = single !== undefined && single.id === activeId
        return (
          <button
            key={cluster.ids.join('|')}
            type="button"
            aria-label={
              single
                ? `${single.title ?? single.label}, ${single.label}`
                : `${cluster.pins.length} places here: ${cluster.pins.map((pin) => pin.label).join(', ')}`
            }
            aria-pressed={single ? isActive : undefined}
            onPointerEnter={() => single && onActiveChange?.(single.id)}
            onPointerLeave={() => single && onActiveChange?.(null)}
            onFocus={() => single && onActiveChange?.(single.id)}
            onBlur={() => single && onActiveChange?.(null)}
            onClick={() => (single ? onPinSelect?.(single.id) : onClusterSelect?.(cluster.ids))}
            className={cn(
              'absolute -translate-x-1/2 -translate-y-full cursor-pointer border-0 font-medium whitespace-nowrap tabular-nums shadow-resting transition-[background-color,color,scale] duration-fast ease-standard motion-reduce:transition-none',
              single
                ? 'h-7 rounded-button px-2.5 text-xs'
                : 'grid size-9 -translate-y-1/2 place-items-center rounded-full text-[13px]',
              isActive
                ? 'z-2 scale-110 bg-ink text-page motion-reduce:scale-100'
                : single
                  ? 'z-1 bg-surface text-ink hover:bg-hover'
                  : 'z-1 bg-ink/85 text-page hover:bg-ink',
            )}
            style={{ left: cluster.x, top: cluster.y }}
          >
            {single ? single.label : cluster.pins.length}
          </button>
        )
      })}
      {onSearchArea ? (
        <button
          type="button"
          onClick={onSearchArea}
          className="absolute top-3 left-1/2 z-3 inline-flex h-8 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-button border border-line bg-surface px-3.5 text-xs font-medium text-ink shadow-floating transition-[background-color] duration-fast ease-standard hover:bg-hover motion-reduce:transition-none"
        >
          <Search size={14} strokeWidth={1.8} aria-hidden="true" />
          Search this area
        </button>
      ) : null}
    </div>
  )
}

export default MapPins
