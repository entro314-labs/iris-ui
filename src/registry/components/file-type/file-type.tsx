import type { CSSProperties, HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

export type FileCategory =
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'image'
  | 'video'
  | 'audio'
  | 'archive'
  | 'code'
  | 'data'
  | 'other'

const extensions: Record<Exclude<FileCategory, 'other'>, string[]> = {
  document: ['pdf', 'doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'mdx', 'pages', 'epub'],
  spreadsheet: ['xls', 'xlsx', 'ods', 'numbers', 'csv', 'tsv'],
  presentation: ['ppt', 'pptx', 'odp', 'key'],
  image: [
    'png',
    'jpg',
    'jpeg',
    'gif',
    'webp',
    'avif',
    'heic',
    'svg',
    'bmp',
    'tiff',
    'ico',
    'psd',
    'fig',
  ],
  video: ['mp4', 'mov', 'm4v', 'webm', 'avi', 'mkv'],
  audio: ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg'],
  archive: ['zip', 'gz', 'tgz', 'tar', 'rar', '7z', 'bz2', 'dmg', 'iso'],
  code: [
    'ts',
    'tsx',
    'js',
    'jsx',
    'mjs',
    'cjs',
    'css',
    'scss',
    'html',
    'vue',
    'svelte',
    'py',
    'go',
    'rs',
    'rb',
    'php',
    'java',
    'kt',
    'swift',
    'c',
    'cpp',
    'h',
    'cs',
    'sh',
    'zsh',
  ],
  data: ['json', 'yaml', 'yml', 'toml', 'xml', 'sql', 'env', 'ini', 'parquet', 'db', 'sqlite'],
}
const mimes: Array<[RegExp, FileCategory]> = [
  [/^image\//, 'image'],
  [/^video\//, 'video'],
  [/^audio\//, 'audio'],
  [/zip|tar|gzip|compressed/, 'archive'],
  [/spreadsheet|excel|csv/, 'spreadsheet'],
  [/presentation|powerpoint/, 'presentation'],
  [/json|xml|yaml|sql/, 'data'],
  [/pdf|msword|wordprocessing|^text\//, 'document'],
]

/**
 * The extension and family of a file from its name, path, URL or MIME type: `report.pdf`,
 * `/exports/rows.csv?v=2`, `image/png`. Unknown names come back as `other`.
 */
export function fileTypeOf(input: string): { extension: string; category: FileCategory } {
  const value = input.trim().toLowerCase()
  if (value.includes('/') && !value.includes('.') && /^[a-z]+\/[\w.+-]+$/.test(value)) {
    const category = mimes.find(([pattern]) => pattern.test(value))?.[1] ?? 'other'
    const subtype = value.split('/')[1] ?? ''
    return { extension: subtype.replace(/^(x-|vnd\.)/, '').split(/[.+]/)[0] ?? '', category }
  }
  const file = value.split(/[?#]/)[0]?.split('/').pop() ?? ''
  const dot = file.lastIndexOf('.')
  // `.env` and `Dockerfile`-style names: a leading dot is the whole extension, no dot means none.
  const extension = dot !== -1 ? file.slice(dot + 1) : ''
  const category =
    (Object.keys(extensions) as Array<Exclude<FileCategory, 'other'>>).find((key) =>
      extensions[key].includes(extension),
    ) ?? 'other'
  return { extension, category }
}

/** Families take the chart series colours as a quiet tint on the label band; the label stays ink. */
const tints: Record<FileCategory, string> = {
  document: 'var(--series-1)',
  spreadsheet: 'var(--series-4)',
  presentation: 'var(--series-3)',
  image: 'var(--series-2)',
  video: 'var(--series-2)',
  audio: 'var(--series-2)',
  archive: 'var(--ink-3)',
  code: 'var(--series-1)',
  data: 'var(--series-4)',
  other: 'var(--ink-3)',
}
const names: Record<FileCategory, string> = {
  document: 'document',
  spreadsheet: 'spreadsheet',
  presentation: 'presentation',
  image: 'image',
  video: 'video',
  audio: 'audio',
  archive: 'archive',
  code: 'code file',
  data: 'data file',
  other: 'file',
}

export type FileTypeSize = 'sm' | 'md' | 'lg'
const heights: Record<FileTypeSize, number> = { sm: 28, md: 36, lg: 48 }

export interface FileTypeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** A file name, path, URL or MIME type. */
  type: string
  /** Text on the band; defaults to the extension, cut to four characters. */
  label?: string
  size?: FileTypeSize
}

/**
 * A page with a folded corner and the file's extension on a band, tinted by its family, for
 * attachments, uploads and file lists.
 */
export function FileType({ type, label, size = 'md', className, style, ...props }: FileTypeProps) {
  const { extension, category } = fileTypeOf(type)
  const text = (label ?? extension).slice(0, 4).toUpperCase()
  const height = heights[size]
  return (
    <span
      role="img"
      aria-label={`${extension ? `${extension.toUpperCase()} ` : ''}${names[category]}`}
      {...props}
      className={cn('relative inline-block flex-none align-middle', className)}
      style={
        {
          width: (height * 24) / 30,
          height,
          '--file-tint': tints[category],
          ...style,
        } as CSSProperties
      }
    >
      <svg
        viewBox="0 0 24 30"
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden="true"
      >
        {/* The page: surface fill and a hairline edge, with the corner folded over on the inset ground. */}
        <path
          d="M3.5 .5h11.6L23.5 8.9v17.6a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3v-23a3 3 0 0 1 3-3z"
          fill="var(--surface)"
          stroke="var(--line-strong)"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M15.1 .5v5.4a3 3 0 0 0 3 3h5.4"
          fill="var(--inset)"
          stroke="var(--line-strong)"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      </svg>
      {text ? (
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-[14%] left-[-12%] rounded-[3px] px-[0.35em] py-[0.2em] font-code leading-none font-semibold tracking-[.02em] text-ink shadow-hairline',
            'bg-[color-mix(in_oklab,var(--file-tint)_18%,var(--surface))]',
          )}
          style={{ fontSize: Math.max(7, height * 0.22) }}
        >
          {text}
        </span>
      ) : null}
    </span>
  )
}

export default FileType
