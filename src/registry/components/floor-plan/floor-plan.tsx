'use client'

import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'
import { Switch } from '@/registry/components/switch/switch'

export interface FloorRoom {
  id: string
  name: string
  /** Position and size in metres, from the plan's top left corner. */
  x: number
  y: number
  width: number
  height: number
  /** Outdoor spaces such as balconies are drawn lighter and kept out of the indoor total. */
  outdoor?: boolean
}

export interface FloorDoor {
  /** The hinge, in metres. */
  x: number
  y: number
  /** Door leaf width in metres. */
  width?: number
  /** The wall the door sits in: horizontal or vertical. */
  wall: 'horizontal' | 'vertical'
  /** Which way the leaf swings, as a quarter turn from the wall. */
  swing?: 1 | -1
}

export interface FloorFurniture {
  label: string
  x: number
  y: number
  width: number
  height: number
}

export interface FloorPlanProps {
  rooms: FloorRoom[]
  doors?: FloorDoor[]
  furniture?: FloorFurniture[]
  /** The selected room. */
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (id: string | null) => void
  /** Names the plan for screen readers, such as "Two-bedroom flat in Kypseli". */
  label: string
  locale?: string
  className?: string
}

const SCALE = 40
const WALL = 3
const noDoors: FloorDoor[] = []
const noFurniture: FloorFurniture[] = []

/**
 * A floor plan drawn from rooms in metres: each room shows its name and measured area and can be
 * selected, with layers for doors and furniture switched on and off. The indoor total sits under
 * the plan.
 */
export function FloorPlan({
  rooms,
  doors = noDoors,
  furniture = noFurniture,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  label,
  locale = 'en-GB',
  className,
}: FloorPlanProps) {
  const uid = useId()
  const [inner, setInner] = useState<string | null>(defaultValue)
  const selected = valueProp === undefined ? inner : valueProp
  const [showDoors, setShowDoors] = useState(true)
  const [showFurniture, setShowFurniture] = useState(true)
  const area = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  const width = Math.max(...rooms.map((room) => room.x + room.width), 1)
  const height = Math.max(...rooms.map((room) => room.y + room.height), 1)
  const indoor = rooms
    .filter((room) => !room.outdoor)
    .reduce((sum, room) => sum + room.width * room.height, 0)
  const current = rooms.find((room) => room.id === selected)

  const choose = (id: string | null) => {
    if (valueProp === undefined) setInner(id)
    onValueChange?.(id)
  }
  const onKeyDown = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(selected === id ? null : id)
    } else if (event.key === 'Escape') choose(null)
  }

  return (
    <figure
      className={cn('m-0 grid min-w-0 gap-3 font-body text-ink', className)}
      aria-labelledby={`${uid}-caption`}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Switch label="Doors" checked={showDoors} onCheckedChange={setShowDoors} />
        <Switch label="Furniture" checked={showFurniture} onCheckedChange={setShowFurniture} />
      </div>
      <svg
        role="group"
        aria-label={label}
        viewBox={`${-WALL} ${-WALL} ${width * SCALE + WALL * 2} ${height * SCALE + WALL * 2}`}
        className="h-auto w-full max-w-full overflow-visible"
      >
        {rooms.map((room) => {
          const isSelected = room.id === selected
          const roomArea = room.width * room.height
          return (
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- an SVG group made a button with role and keys
            <g
              key={room.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${room.name}, ${area.format(roomArea)} square metres${room.outdoor ? ', outdoor' : ''}`}
              onClick={() => choose(isSelected ? null : room.id)}
              onKeyDown={(event) => onKeyDown(event, room.id)}
              className="group/room cursor-pointer outline-none"
            >
              <rect
                x={room.x * SCALE}
                y={room.y * SCALE}
                width={room.width * SCALE}
                height={room.height * SCALE}
                strokeWidth={room.outdoor ? 1.5 : WALL}
                strokeDasharray={room.outdoor ? '6 4' : undefined}
                className={cn(
                  'stroke-ink transition-[fill] duration-fast ease-standard group-hover/room:fill-hover group-focus-visible/room:stroke-accent motion-reduce:transition-none',
                  isSelected ? 'fill-accent-tint' : room.outdoor ? 'fill-inset' : 'fill-surface',
                )}
              />
            </g>
          )
        })}
        {showFurniture ? (
          <g aria-hidden="true" className="pointer-events-none">
            {furniture.map((piece) => (
              <g key={`${piece.label}-${piece.x}-${piece.y}`}>
                <rect
                  x={piece.x * SCALE}
                  y={piece.y * SCALE}
                  width={piece.width * SCALE}
                  height={piece.height * SCALE}
                  rx={4}
                  className="fill-hover stroke-line-strong"
                  strokeWidth={1}
                />
              </g>
            ))}
          </g>
        ) : null}
        {showDoors ? (
          <g aria-hidden="true" className="pointer-events-none">
            {doors.map((door) => {
              const leaf = (door.width ?? 0.8) * SCALE
              const x = door.x * SCALE
              const y = door.y * SCALE
              const swing = door.swing ?? 1
              // The opening is cut from the wall in the page colour, then the leaf and its swing arc are drawn.
              const path =
                door.wall === 'horizontal'
                  ? `M ${x} ${y} L ${x} ${y + swing * leaf} A ${leaf} ${leaf} 0 0 ${swing > 0 ? 0 : 1} ${x + leaf} ${y}`
                  : `M ${x} ${y} L ${x + swing * leaf} ${y} A ${leaf} ${leaf} 0 0 ${swing > 0 ? 1 : 0} ${x} ${y + leaf}`
              return (
                <g key={`${door.x}-${door.y}`}>
                  <line
                    x1={x}
                    y1={y}
                    x2={door.wall === 'horizontal' ? x + leaf : x}
                    y2={door.wall === 'horizontal' ? y : y + leaf}
                    strokeWidth={WALL + 1}
                    className="stroke-page"
                  />
                  <path d={path} fill="none" strokeWidth={1} className="stroke-ink-2" />
                </g>
              )
            })}
          </g>
        ) : null}
        {/* Names and areas sit on top of furniture and doors, so they always read. */}
        <g aria-hidden="true" className="pointer-events-none">
          {rooms.map((room) => {
            const roomArea = room.width * room.height
            return (
              <g key={room.id}>
                <text
                  x={(room.x + room.width / 2) * SCALE}
                  y={(room.y + room.height / 2) * SCALE - 4}
                  textAnchor="middle"
                  className="fill-ink text-[12px] font-medium"
                >
                  {room.name}
                </text>
                <text
                  x={(room.x + room.width / 2) * SCALE}
                  y={(room.y + room.height / 2) * SCALE + 12}
                  textAnchor="middle"
                  className="fill-ink-2 text-[11px] tabular-nums"
                >
                  {area.format(roomArea)} m²
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      <figcaption
        id={`${uid}-caption`}
        className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
      >
        <span className="font-medium">{label}</span>
        <span className="text-ink-2 tabular-nums" aria-live="polite">
          {current
            ? `${current.name}: ${area.format(current.width * current.height)} m², ${area.format(current.width)} × ${area.format(current.height)} m`
            : `${area.format(indoor)} m² indoors`}
        </span>
      </figcaption>
    </figure>
  )
}

export default FloorPlan
