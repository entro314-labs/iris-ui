import type { ImgHTMLAttributes } from 'react'
export type StaticImageData = { src: string; height: number; width: number; blurDataURL?: string }
type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string | StaticImageData
  fill?: boolean
  priority?: boolean
  quality?: number
  placeholder?: string
  blurDataURL?: string
  unoptimized?: boolean
}
export default function Image({
  src,
  fill,
  priority,
  quality,
  placeholder,
  blurDataURL,
  unoptimized,
  style,
  ...rest
}: Props) {
  const url = typeof src === 'string' ? src : src.src
  const s = fill
    ? {
        position: 'absolute' as const,
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover' as const,
        ...style,
      }
    : style
  return <img src={url} loading={priority ? 'eager' : 'lazy'} style={s} {...rest} />
}
