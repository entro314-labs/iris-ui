"use client";

import { isValidElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { TargetAndTransition } from "motion/react";
import { ChevronDown } from "lucide-react";
import { motionTokens } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export interface SplitButtonAction {
  label: string;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  icon?: ReactNode;
}
export interface SplitButtonProps {
  label: string;
  actions: SplitButtonAction[];
  onClick?: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  variant?: "primary" | "secondary";
}

/* One pill, two actions. The whole pill presses in for the main action; the menu half answers in colour only, because Radix
   measures it on pointerdown to place the menu. */
const groupClass = {
  primary:
    "inline-flex items-stretch rounded-button border border-ink bg-ink [transition:transform_var(--duration-spring)_var(--ease-spring)] has-[>:first-child:active:not(:disabled)]:[transform:scale(.97)] has-[>:first-child:active:not(:disabled)]:duration-instant has-[>:first-child:active:not(:disabled)]:ease-standard motion-reduce:transition-none motion-reduce:has-[>:first-child:active:not(:disabled)]:[transform:none]",
  secondary:
    "inline-flex items-stretch rounded-button border border-line bg-surface [transition:transform_var(--duration-spring)_var(--ease-spring)] has-[>:first-child:active:not(:disabled)]:[transform:scale(.97)] has-[>:first-child:active:not(:disabled)]:duration-instant has-[>:first-child:active:not(:disabled)]:ease-standard motion-reduce:transition-none motion-reduce:has-[>:first-child:active:not(:disabled)]:[transform:none]",
};
/* Both halves share the fill and press colours; an open menu keeps its half pressed. */
const halfClass = {
  primary:
    "cursor-pointer bg-ink text-page [-webkit-tap-highlight-color:transparent] transition-[background-color,color,opacity] duration-fast ease-standard enabled:hover:bg-[color-mix(in_oklab,var(--ink)_88%,var(--page))] enabled:active:bg-[color-mix(in_oklab,var(--ink)_80%,var(--page))] disabled:cursor-not-allowed disabled:opacity-52 data-[state=open]:bg-[color-mix(in_oklab,var(--ink)_80%,var(--page))] motion-reduce:transition-none",
  secondary:
    "cursor-pointer bg-surface text-ink [-webkit-tap-highlight-color:transparent] transition-[background-color,color,opacity] duration-fast ease-standard enabled:hover:bg-hover enabled:active:bg-[color-mix(in_oklab,var(--hover),var(--line)_55%)] disabled:cursor-not-allowed disabled:opacity-52 data-[state=open]:bg-[color-mix(in_oklab,var(--hover),var(--line)_55%)] motion-reduce:transition-none",
};
const primaryClass = {
  primary:
    "relative inline-grid min-h-control-md place-items-center rounded-l-button px-4 text-sm leading-[inherit] font-medium",
  secondary:
    "relative inline-grid min-h-control-sm min-w-[142px] place-items-center rounded-l-button px-3 text-xs leading-[inherit] font-medium",
};
const triggerClass = {
  primary:
    "group/trig grid min-h-control-md w-[38px] place-items-center rounded-r-button border-l border-l-[color-mix(in_oklab,var(--page)_18%,var(--ink))]",
  secondary: "group/trig grid min-h-control-sm w-8 place-items-center rounded-r-button border-l border-l-line-soft",
};
/* The menu grows from the trigger edge: offset toward the trigger, scale from the Radix origin, fade quickly; it leaves faster
   than it arrives. Transitions instead of keyframes, so a close that interrupts the open reverses from where the menu is instead
   of snapping to rest first. Radix unmounts when the exit animation ends, so a no-op keyframe (split-button-menu-exit) times the
   exit while the transition does the visual work. */
const menuClass =
  "group/menu z-60 max-w-(--radix-dropdown-menu-content-available-width) min-w-[min(12rem,var(--radix-dropdown-menu-content-available-width))] origin-(--radix-dropdown-menu-content-transform-origin) rounded-panel border border-line bg-surface p-[5px] text-ink shadow-floating [--menu-x:0px] [--menu-y:-5px] [transition:opacity_var(--duration-fast)_var(--ease-enter),transform_var(--duration-spring)_var(--ease-spring)] data-[side=left]:[--menu-x:5px] data-[side=left]:[--menu-y:0px] data-[side=right]:[--menu-x:-5px] data-[side=right]:[--menu-y:0px] data-[side=top]:[--menu-y:5px] data-[state=open]:starting:opacity-0 data-[state=open]:starting:[transform:translate(var(--menu-x),var(--menu-y))_scale(.97)] data-[state=closed]:pointer-events-none data-[state=closed]:animate-split-button-menu-exit data-[state=closed]:opacity-0 data-[state=closed]:[transform:translate(calc(var(--menu-x)*.5),calc(var(--menu-y)*.5))_scale(.985)] data-[state=closed]:[transition:opacity_130ms_var(--ease-standard),transform_130ms_var(--ease-standard)] motion-reduce:[transform:none] motion-reduce:[transition:opacity_var(--duration-instant)_linear] motion-reduce:data-[state=closed]:[transform:none] motion-reduce:data-[state=closed]:[transition:opacity_var(--duration-instant)_linear]";
/* Highlight follows the pointer and arrow keys instantly, like a native menu. */
const itemClass =
  "flex min-h-control-sm cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-panel)-6px)] px-[11px] text-sm leading-[inherit] outline-none [transition:opacity_var(--duration-standard)_var(--ease-enter)_calc(min(var(--i,0),4)*35ms),transform_var(--duration-standard)_var(--ease-enter)_calc(min(var(--i,0),4)*35ms)] data-disabled:cursor-default data-disabled:opacity-45 data-highlighted:bg-hover group-data-[state=open]/menu:starting:opacity-0 group-data-[state=open]/menu:starting:[transform:translate(calc(var(--menu-x)*.4),calc(var(--menu-y)*.4))] motion-reduce:transition-none";

const rest: TargetAndTransition = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
const fadeIn: TargetAndTransition = { ...rest, opacity: 0 };
const fadeOut: TargetAndTransition = { opacity: 0, transition: { duration: motionTokens.duration.instant } };
const glyphIn: TargetAndTransition = { opacity: 0, y: 5, filter: `blur(${motionTokens.blur.soft}px)` };
const glyphOut: TargetAndTransition = {
  opacity: 0,
  y: -4,
  filter: `blur(${motionTokens.blur.subtle}px)`,
  transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
};
const iconIn: TargetAndTransition = { opacity: 0, scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` };
const iconOut: TargetAndTransition = {
  ...iconIn,
  transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
};
/** Scale rides the spring; opacity and blur tween so blur never overshoots below zero. */
const iconEnter = {
  ...motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
  filter: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
} as const;

/** Names the icon element, so swapping Copy for Check morphs while a re-render of the same icon stays still. */
function iconKey(node: ReactNode): string {
  if (!isValidElement(node))
    return typeof node === "string" || typeof node === "number" || typeof node === "bigint" ? String(node) : "";
  const type = node.type as string | { displayName?: string; name?: string };
  return typeof type === "string" ? type : (type?.displayName ?? type?.name ?? "icon");
}

/** Springs the slot to the natural width of its content when the label changes; other resizes (a late web font) jump. */
function useMorphWidth(content: RefObject<HTMLElement | null>, key: string, reduced: boolean) {
  const width = useMotionValue<number | "auto">("auto");
  const lastKey = useRef(key),
    armedUntil = useRef(0);
  useLayoutEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    armedUntil.current = performance.now() + 700;
  }, [key]);
  useEffect(() => {
    const node = content.current,
      slot = node?.parentElement;
    if (!node || !slot || typeof ResizeObserver === "undefined") return;
    let measured = false;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.contentRect.width;
      if (!next || !measured || reduced || performance.now() > armedUntil.current) {
        measured = next > 0;
        width.jump(next || "auto");
        delete slot.dataset.morphing;
        return;
      }
      slot.dataset.morphing = "";
      animate(width, next, {
        ...motionTokens.spring.morph,
        onComplete: () => {
          delete slot.dataset.morphing;
        },
      });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [content, reduced, width]);
  return width;
}

type Glyph = { id: string; char: string; order: number };
/** Splits a label into user-perceived characters, so an accented letter or an emoji morphs as one glyph. */
const graphemer = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = (text: string) => Array.from(graphemer.segment(text), (part) => part.segment);
const toGlyphs = (chars: string[], seq: number): Glyph[] =>
  chars.map((char, order) => ({ id: `${seq}:${order}`, char, order }));

/** Shared leading and trailing characters keep their identity, so "Copy page" to "Copied" only replaces the changed letters. */
function useGlyphs(text: string) {
  const [state, setState] = useState(() => ({ text, seq: 0, glyphs: toGlyphs(graphemes(text), 0) }));
  if (state.text === text) return state.glyphs;
  const prev = graphemes(state.text),
    next = graphemes(text);
  let start = 0,
    end = 0;
  while (start < prev.length && start < next.length && prev[start] === next[start]) start++;
  while (
    end < prev.length - start &&
    end < next.length - start &&
    prev[prev.length - 1 - end] === next[next.length - 1 - end]
  )
    end++;
  if (start < 2) start = 0;
  if (end < 2) end = 0;
  const seq = state.seq + 1;
  const glyphs = [
    ...state.glyphs.slice(0, start),
    ...toGlyphs(next.slice(start, next.length - end), seq),
    ...state.glyphs.slice(state.glyphs.length - end),
  ];
  setState({ text, seq, glyphs });
  return glyphs;
}

function MorphText({ text, reduced }: { text: string; reduced: boolean }) {
  const glyphs = useGlyphs(text);
  return (
    <span className="relative inline-flex flex-none whitespace-pre">
      <AnimatePresence mode="popLayout" initial={false}>
        {glyphs.map((glyph) => (
          <motion.span
            key={glyph.id}
            className="inline-block"
            layout={reduced ? false : "position"}
            layoutDependency={text}
            initial={reduced ? fadeIn : glyphIn}
            animate={rest}
            exit={reduced ? fadeOut : glyphOut}
            transition={
              reduced
                ? { duration: motionTokens.duration.instant }
                : {
                    duration: motionTokens.duration.standard,
                    ease: [...motionTokens.ease.enter],
                    delay: Math.min(glyph.order * motionTokens.stagger.char, 0.1),
                    layout: motionTokens.spring.morph,
                  }
            }
          >
            {glyph.char}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

/** The main action morphs its icon and label in place while its width follows on a spring; the menu half never scales, so the menu opens from a still anchor. */
export function SplitButton({ label, actions, onClick, disabled, icon, variant = "primary" }: SplitButtonProps) {
  const reduced = useReducedMotion() ?? false;
  const contentRef = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // True while the menu is being driven by a pointer, so the focus that returns to the trigger on close carries no ring.
  const pointer = useRef(false);
  const glyph = iconKey(icon);
  const width = useMorphWidth(contentRef, `${glyph}|${label}`, reduced);
  return (
    <DropdownPrimitive.Root>
      <div className={groupClass[variant]}>
        <button
          className={cn(halfClass[variant], primaryClass[variant])}
          type="button"
          onClick={onClick}
          disabled={disabled}
        >
          <motion.span
            className="inline-flex min-w-0 items-center data-morphing:[clip-path:inset(-50%_calc(var(--space-2)*-1))]"
            style={{ width }}
            aria-hidden="true"
          >
            <span ref={contentRef} className="inline-flex flex-none items-center gap-2 whitespace-nowrap">
              {icon ? (
                <span className="inline-grid flex-none place-items-center">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={glyph}
                      className="inline-flex items-center justify-center [grid-area:1/1]"
                      initial={reduced ? fadeIn : iconIn}
                      animate={rest}
                      exit={reduced ? fadeOut : iconOut}
                      transition={reduced ? { duration: motionTokens.duration.instant } : iconEnter}
                    >
                      {icon}
                    </motion.span>
                  </AnimatePresence>
                </span>
              ) : null}
              <MorphText text={label} reduced={reduced} />
            </span>
          </motion.span>
          <span className="absolute size-px overflow-hidden whitespace-nowrap [clip:rect(0_0_0_0)]" aria-live="polite">
            {label}
          </span>
        </button>
        <DropdownPrimitive.Trigger
          ref={trigger}
          className={cn(halfClass[variant], triggerClass[variant])}
          type="button"
          aria-label={`${label} more actions`}
          disabled={disabled}
          onPointerDown={() => {
            pointer.current = true;
          }}
          onKeyDown={() => {
            pointer.current = false;
          }}
        >
          <ChevronDown
            className="[transition:transform_var(--duration-spring)_var(--ease-spring)] group-data-[state=open]/trig:[transform:rotate(180deg)] motion-reduce:transition-none"
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </DropdownPrimitive.Trigger>
      </div>
      <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content
          className={menuClass}
          sideOffset={4}
          align="end"
          collisionPadding={12}
          loop
          onPointerDownCapture={() => {
            pointer.current = true;
          }}
          onKeyDownCapture={() => {
            pointer.current = false;
          }}
          onCloseAutoFocus={(event) => {
            // A press on another control keeps that control's focus; otherwise focus returns to the trigger, without a ring.
            const focused = document.activeElement;
            const inside = event.currentTarget instanceof Node && focused && event.currentTarget.contains(focused);
            if (!pointer.current || (focused && focused !== document.body && !inside)) return;
            event.preventDefault();
            trigger.current?.focus({ focusVisible: false });
          }}
        >
          {actions.map((action, index) => (
            <DropdownPrimitive.Item
              key={action.label}
              className={cn(
                itemClass,
                action.destructive && "text-red data-highlighted:bg-[color-mix(in_oklab,var(--red)_8%,var(--surface))]",
              )}
              style={{ "--i": index } as CSSProperties}
              disabled={action.disabled}
              onSelect={action.onSelect}
            >
              {action.icon ? (
                <span className="inline-flex" aria-hidden="true">
                  {action.icon}
                </span>
              ) : null}
              {action.label}
            </DropdownPrimitive.Item>
          ))}
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}

export default SplitButton;
