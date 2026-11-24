import { encode } from 'uqr'

import { cn } from '@/lib/utils'

export interface QrCodeProps {
  /** What the code says: an address, a setup key, any text. */
  value: string
  /** What the code is for, read to people who cannot see it. */
  label: string
  /** The side of the code in pixels. */
  size?: number
  /**
   * How much of the code may be damaged or covered and still read: `L` 7%, `M` 15%, `Q` 25%, `H`
   * 30%. More correction makes a denser code.
   */
  errorCorrection?: 'L' | 'M' | 'Q' | 'H'
  className?: string
}

/** The quiet zone the QR standard asks for, in modules. */
const BORDER = 4

/**
 * A QR code as one SVG path. It stays dark on a white plate in both themes: phone cameras read dark
 * modules on light, and many do not read the reverse.
 */
export function QrCode({
  value,
  label,
  size = 176,
  errorCorrection = 'M',
  className,
}: QrCodeProps) {
  const { data, size: modules } = encode(value, { ecc: errorCorrection, border: BORDER })
  // One run per row stretch keeps the path short: "M x y h n v 1 h -n z".
  let path = ''
  data.forEach((row, y) => {
    let start = -1
    for (let x = 0; x <= modules; x++) {
      if (row[x]) {
        if (start < 0) start = x
      } else if (start >= 0) {
        path += `M${start} ${y}h${x - start}v1h${start - x}z`
        start = -1
      }
    }
  })
  return (
    <svg
      className={cn('block flex-none rounded-control', className)}
      width={size}
      height={size}
      viewBox={`0 0 ${modules} ${modules}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      {/* tokens-allow: a QR code is scanned dark on light, whatever the theme */}
      <rect width={modules} height={modules} fill="#fff" />
      {/* tokens-allow: a QR code is scanned dark on light, whatever the theme */}
      <path d={path} fill="#000" />
    </svg>
  )
}

export default QrCode
