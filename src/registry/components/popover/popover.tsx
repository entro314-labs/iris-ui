"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { forwardRef } from "react";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export const Popover = PopoverPrimitive.Root;
export const PopoverClose = PopoverPrimitive.Close;

/** The trigger anchors the panel, so it opts out of press-scale: a scaled rect measured on open would shift the panel as the trigger springs back. */
export const PopoverTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>>(
  function PopoverTrigger({ className, ...props }, ref) {
    return <PopoverPrimitive.Trigger {...props} ref={ref} className={cn("enabled:active:transform-none", className)} />;
  },
);

PopoverTrigger.displayName = "PopoverTrigger";

export const PopoverContent = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>>(
  function PopoverContent({ className, align = "start", sideOffset = 6, collisionPadding = 10, ...props }, ref) {
    return (
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          {...props}
          ref={ref}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          // The panel starts a few pixels toward its trigger and settles on a spring; it leaves faster than it arrives. Transitions
          // instead of keyframes, so a close that interrupts the open, or a reopen during the close, reverses from where the panel is.
          // Radix unmounts when the exit animation ends, so a no-op keyframe times the exit while the transition does the visual work.
          className={cn(
            "z-80 max-w-[min(22rem,calc(100vw_-_20px))] min-w-48 origin-(--radix-popover-content-transform-origin) rounded-panel border border-line bg-surface p-4 text-ink shadow-floating [--popover-x:0px] [--popover-y:-5px] [transition:opacity_var(--duration-fast)_var(--ease-enter),transform_var(--duration-spring)_var(--ease-spring)] focus:outline-none",
            "data-[side=left]:[--popover-x:5px] data-[side=left]:[--popover-y:0px] data-[side=right]:[--popover-x:-5px] data-[side=right]:[--popover-y:0px] data-[side=top]:[--popover-y:5px]",
            "starting:data-[state=open]:[transform:translate(var(--popover-x),var(--popover-y))_scale(.97)] starting:data-[state=open]:opacity-0",
            "data-[state=closed]:pointer-events-none data-[state=closed]:animate-popover-exit data-[state=closed]:opacity-0 data-[state=closed]:[transform:translate(calc(var(--popover-x)*.5),calc(var(--popover-y)*.5))_scale(.98)] data-[state=closed]:[transition:opacity_var(--duration-fast)_var(--ease-standard),transform_var(--duration-fast)_var(--ease-standard)]",
            "motion-reduce:transform-none motion-reduce:[transition:opacity_var(--duration-instant)_var(--ease-standard)] motion-reduce:data-[state=closed]:transform-none motion-reduce:data-[state=closed]:[transition:opacity_var(--duration-instant)_var(--ease-standard)]",
            className,
          )}
        />
      </PopoverPrimitive.Portal>
    );
  },
);

PopoverContent.displayName = "PopoverContent";
