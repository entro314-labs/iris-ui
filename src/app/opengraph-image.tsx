import { OG_SIZE, ogImage } from '@/site/og'

export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'Iris UI, the interface kit for AI products'

export default function Image() {
  return ogImage({
    eyebrow: 'Iris UI',
    title: 'The interface kit your AI product can grow into',
    description:
      'Components and page blocks on one calm token set, in light and dark, installable with shadcn.',
    footer: 'irisui.dev',
  })
}
