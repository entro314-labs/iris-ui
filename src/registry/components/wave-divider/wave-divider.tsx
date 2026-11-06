import { cn } from '@/lib/utils'

export interface WaveDividerProps {
  /** Height of the band in px. */
  height?: number
  /** Drift speed as a multiple of the default: 2 drifts twice as fast, 0.5 half as fast. */
  speed?: number
  className?: string
}

/**
 * Three swells in a 1440 × 112 strip: where each rests, how far it swings, where its wave starts (a
 * share of one wavelength), its colour and opacity, how long one loop takes, and its direction.
 */
const layers = [
  {
    y: 64,
    swell: 36,
    phase: 0,
    stroke: 'stroke-accent',
    opacity: 0.45,
    seconds: 26,
    reverse: false,
  },
  {
    y: 74,
    swell: 30,
    phase: 0.35,
    stroke: 'stroke-series-4',
    opacity: 0.36,
    seconds: 38,
    reverse: true,
  },
  {
    y: 56,
    swell: 44,
    phase: 0.65,
    stroke: 'stroke-series-2',
    opacity: 0.3,
    seconds: 47,
    reverse: false,
  },
] as const
const swell = (y: number, height: number) =>
  `M0 ${y} C240 ${y - height} 480 ${y - height} 720 ${y} C960 ${y + height} 1200 ${y + height} 1440 ${y}`

/**
 * A decorative band between sections: three thin sine swells drifting past each other at different
 * speeds and in different directions. Each swell repeats along a strip twice the band's width, so
 * sliding it by half loops without a seam. Hidden from assistive technology; with reduced motion
 * the swells stand still.
 */
export function WaveDivider({ height = 96, speed = 1, className }: WaveDividerProps) {
  const pace = speed > 0 ? speed : 1
  return (
    <div
      className={cn('pointer-events-none relative w-full overflow-hidden', className)}
      style={{ height }}
      aria-hidden="true"
    >
      {layers.map((layer) => (
        <svg
          key={layer.seconds}
          className="absolute inset-y-0 left-0 h-full w-[200%] animate-wave-divider-drift motion-reduce:animate-none"
          style={{
            animationDuration: `${layer.seconds / pace}s`,
            animationDirection: layer.reverse ? 'reverse' : 'normal',
          }}
          viewBox="0 0 2880 112"
          preserveAspectRatio="none"
          fill="none"
          focusable="false"
        >
          {[0, 1440, 2880].map((offset) => (
            <path
              key={offset}
              className={layer.stroke}
              transform={`translate(${offset - layer.phase * 1440} 0)`}
              d={swell(layer.y, layer.swell)}
              strokeOpacity={layer.opacity}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      ))}
    </div>
  )
}

export default WaveDivider
