import fs from 'node:fs'
import path from 'node:path'

import { ImageResponse } from 'next/og'

/** Social preview size (Open Graph and X cards). */
export const OG_SIZE = { width: 1200, height: 630 }

// Read from the favicon source rather than shared with the client header, so the two module graphs stay apart.
const markUri = `data:image/svg+xml;base64,${fs.readFileSync(path.join(process.cwd(), 'src/app/icon.svg')).toString('base64')}`

/**
 * A social preview card in the Iris look: the mark and an eyebrow, a large title, a line of
 * description, and a footer with the site and an optional status. Set in Geist, which next/og
 * bundles as its default face.
 */
export function ogImage({
  eyebrow,
  title,
  description,
  footer,
  status,
}: {
  eyebrow: string
  title: string
  description: string
  footer: string
  status?: 'new' | 'updated'
}) {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '72px 80px',
        background: '#FAFAFA',
        color: '#1C1F24',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        {/* oxlint-disable-next-line nextjs/no-img-element -- next/og renders plain elements, not next/image */}
        <img src={markUri} width={56} height={56} alt="" />
        <span style={{ fontSize: 28, color: '#5B616B' }}>{eyebrow}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <span style={{ fontSize: 92, letterSpacing: '-0.035em', lineHeight: 1.02 }}>{title}</span>
        <span style={{ fontSize: 32, lineHeight: 1.4, color: '#5B616B', maxWidth: 980 }}>
          {description}
        </span>
      </div>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 26, color: '#5B616B' }}
      >
        <span>{footer}</span>
        {status && (
          <span
            style={{
              display: 'flex',
              padding: '6px 16px',
              borderRadius: 999,
              background: status === 'new' ? '#E8F1FE' : '#EEF0F3',
              color: status === 'new' ? '#1A6FD6' : '#5B616B',
              fontSize: 22,
            }}
          >
            {status === 'new' ? 'New' : 'Updated'}
          </span>
        )}
      </div>
    </div>,
    OG_SIZE,
  )
}
