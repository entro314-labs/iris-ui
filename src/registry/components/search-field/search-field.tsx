'use client'
import { Search, X as Xmark } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { forwardRef, useId, useRef } from 'react'
import type { InputHTMLAttributes } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  value: string
  onValueChange: (value: string) => void
}
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { label, value, onValueChange, id, className, ...props },
  ref,
) {
  const generated = useId()
  const controlId = id ?? generated
  const reduced = useReducedMotion()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const setRefs = (node: HTMLInputElement | null) => {
    inputRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }
  // Clearing returns focus to the field, since the clear button unmounts under the pointer.
  function clear() {
    onValueChange('')
    inputRef.current?.focus()
  }
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={controlId} className="text-sm leading-body font-medium tracking-body">
        {label}
      </label>
      {/* Focus darkens the border; the shell never changes size. */}
      <div
        className="group/shell flex min-h-control-md items-center gap-2 rounded-control border border-line-strong bg-surface px-3 transition-[border-color] duration-fast ease-standard focus-within:border-ink hover:border-ink motion-reduce:transition-none"
        data-filled={value ? 'true' : undefined}
      >
        {/* The glass wakes up with the field: muted at rest, full contrast while searching. */}
        <Search
          width={18}
          height={18}
          className="flex-[0_0_auto] text-ink-3 transition-[color] duration-fast ease-standard group-focus-within/shell:text-ink group-data-[filled=true]/shell:text-ink motion-reduce:transition-none"
          aria-hidden="true"
        />
        <input
          {...props}
          ref={setRefs}
          id={controlId}
          type="search"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn(
            'w-full min-w-0 border-0 bg-transparent text-(length:--text-sm) tracking-body text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden',
            className,
          )}
        />
        {/* The clear button has a reserved slot, so the field never changes width when it appears or leaves. */}
        <span className="grid size-6 flex-[0_0_auto] place-items-center">
          <AnimatePresence initial={false}>
            {value ? (
              <motion.button
                key="clear"
                type="button"
                className="grid size-6 flex-[0_0_auto] place-items-center rounded-button border-0 bg-transparent text-ink-3 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard)] hover:bg-hover hover:text-ink motion-reduce:transition-none"
                tabIndex={0}
                onClick={clear}
                aria-label="Clear search"
                initial={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.8, filter: `blur(${motionTokens.blur.subtle}px)` }
                }
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        scale: 0.8,
                        filter: `blur(${motionTokens.blur.subtle}px)`,
                        transition: {
                          duration: motionTokens.duration.instant,
                          ease: [...motionTokens.ease.standard],
                        },
                      }
                }
                whileTap={
                  reduced
                    ? undefined
                    : {
                        scale: 0.96,
                        transition: {
                          duration: motionTokens.duration.instant,
                          ease: [...motionTokens.ease.standard],
                        },
                      }
                }
                transition={
                  reduced
                    ? { duration: motionTokens.duration.instant }
                    : {
                        ...motionTokens.spring.snappy,
                        opacity: { duration: motionTokens.duration.fast },
                        filter: { duration: motionTokens.duration.fast },
                      }
                }
              >
                <Xmark width={16} height={16} aria-hidden="true" />
              </motion.button>
            ) : null}
          </AnimatePresence>
        </span>
      </div>
    </div>
  )
})
