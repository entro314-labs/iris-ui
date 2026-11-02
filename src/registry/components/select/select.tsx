"use client";

import { forwardRef, useId, useRef, useState } from "react";
import type { ComponentPropsWithoutRef } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Variants } from "motion/react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn, focusFromPointer } from "@/lib/utils";
import { motionTokens } from "@/lib/motion-tokens";

export interface SelectProps extends Omit<ComponentPropsWithoutRef<typeof SelectPrimitive.Root>, "children"> {
  label: string;
  description?: string;
  placeholder?: string;
  id?: string;
  className?: string;
  options: { value: string; label: string; disabled?: boolean }[];
}

/** The shown value rolls in the direction of the list: a later option rises from below, an earlier one drops from above. */
const valueRoll: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${direction * 0.35}em`,
    filter: `blur(${motionTokens.blur.soft}px)`,
  }),
  center: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${direction * -0.3}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
  }),
};
/** Reduced motion keeps a short crossfade; the resting state matches valueRoll so server and client markup agree. */
const valueFade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: motionTokens.duration.instant } },
  exit: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
};

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    label,
    description,
    placeholder = "Select an option",
    options,
    id,
    className,
    disabled,
    onValueChange,
    ...rootProps
  },
  ref,
) {
  const generatedId = useId();
  const trigger = useRef<HTMLButtonElement | null>(null);
  // True while the menu is being driven by a pointer, so the focus that returns to the trigger on close carries no ring.
  const pointer = useRef(false);
  const controlId = id ?? generatedId;
  const hintId = description ? `${controlId}-description` : undefined;
  const reduceMotion = useReducedMotion();
  const [uncontrolledValue, setUncontrolledValue] = useState(rootProps.defaultValue ?? "");
  const currentValue = rootProps.value ?? uncontrolledValue;
  const index = options.findIndex((option) => option.value === currentValue);
  const shown = currentValue ? (options[index]?.label ?? "") : placeholder;
  const [previousIndex, setPreviousIndex] = useState(index);
  const [direction, setDirection] = useState(1);
  if (previousIndex !== index) {
    setPreviousIndex(index);
    setDirection(index > previousIndex ? 1 : -1);
  }

  return (
    <div className="grid min-w-0 gap-2">
      <label className="text-sm/[inherit] font-medium" htmlFor={controlId}>
        {label}
      </label>
      <SelectPrimitive.Root
        {...rootProps}
        disabled={disabled}
        onValueChange={(next) => {
          setUncontrolledValue(next);
          onValueChange?.(next);
        }}
      >
        <SelectPrimitive.Trigger
          ref={(node) => {
            trigger.current = node;
            if (typeof ref === "function") ref(node);
            else if (ref) ref.current = node;
          }}
          id={controlId}
          aria-describedby={hintId}
          onPointerDown={(event) => {
            pointer.current = true;
            focusFromPointer(event);
          }}
          onKeyDown={() => {
            pointer.current = false;
          }}
          // The trigger anchors the floating menu. Radix opens on pointerdown and measures this box, so it never scales: press feedback is color only.
          className={cn(
            "group/select relative box-border flex min-h-control-md w-full cursor-pointer items-center justify-between gap-3 rounded-control border border-line bg-surface px-3 text-left text-sm/[inherit] text-ink transition-[border-color,background-color,box-shadow] duration-fast ease-standard motion-reduce:transition-none",
            "hover:not-data-disabled:border-line-strong hover:not-data-disabled:bg-hover focus-visible:border-line-strong active:not-data-disabled:border-line-strong active:not-data-disabled:bg-hover data-[state=open]:border-line-strong data-[state=open]:bg-hover data-disabled:cursor-not-allowed data-disabled:opacity-50",
            className,
          )}
        >
          {/* Radix keeps the real value for assistive tech; the visible copy below animates between values. */}
          <span className="sr-only">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
          <span
            className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] [&>[data-placeholder]]:text-ink-3 [&>span]:col-start-1 [&>span]:row-start-1 [&>span]:min-w-0 [&>span]:truncate"
            aria-hidden="true"
          >
            <AnimatePresence initial={false} custom={direction}>
              <motion.span
                key={currentValue ? `value-${currentValue}` : "placeholder"}
                data-placeholder={currentValue ? undefined : ""}
                custom={direction}
                variants={reduceMotion ? valueFade : valueRoll}
                initial="enter"
                animate="center"
                exit="exit"
              >
                {shown}
              </motion.span>
            </AnimatePresence>
          </span>
          <SelectPrimitive.Icon className="inline-flex flex-none text-ink-3 [transition:transform_var(--duration-spring)_var(--ease-spring),color_var(--duration-fast)_var(--ease-standard)] group-data-[state=open]/select:[transform:rotate(180deg)] motion-reduce:transition-none">
            <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          {/* Radix holds the animation until the menu is positioned, so it always grows from the trigger edge. */}
          <SelectPrimitive.Content
            className="z-1000 box-border max-h-[min(320px,var(--radix-select-content-available-height))] w-(--radix-select-trigger-width) max-w-[min(24rem,calc(100vw_-_20px))] min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) animate-select-in overflow-hidden rounded-[calc(var(--radius-control)_+_2px)] border border-line bg-surface p-1.5 text-ink shadow-floating [--menu-x:0px] [--menu-y:-6px] data-[side=left]:[--menu-x:6px] data-[side=left]:[--menu-y:0px] data-[side=right]:[--menu-x:-6px] data-[side=right]:[--menu-y:0px] data-[side=top]:[--menu-y:6px] data-[state=closed]:animate-select-out motion-reduce:animate-select-fade-in motion-reduce:data-[state=closed]:animate-select-fade-out"
            position="popper"
            sideOffset={4}
            collisionPadding={12}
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
            <SelectPrimitive.ScrollUpButton className="grid h-7 place-items-center text-ink-3">
              <ChevronUp size={16} strokeWidth={1.75} aria-hidden="true" />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport className="py-0.5">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="relative flex min-h-9 cursor-default items-center rounded-[calc(var(--radius-control)_-_4px)] pr-[34px] pl-[11px] text-sm/[inherit] text-ink outline-none select-none transition-[background-color,color] duration-instant ease-standard data-disabled:opacity-45 data-highlighted:bg-hover motion-reduce:transition-none"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute right-2.5 inline-flex animate-select-indicator-in items-center text-ink motion-reduce:animate-none">
                    <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className="grid h-7 place-items-center text-ink-3">
              <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {description && (
        <span id={hintId} className="text-xs/[inherit] text-ink-3">
          {description}
        </span>
      )}
    </div>
  );
});
