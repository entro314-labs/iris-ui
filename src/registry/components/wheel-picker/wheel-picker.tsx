"use client";

import type { ComponentProps } from "react";
import * as Wheel from "./core";
import type * as WheelTypes from "./types";
import { cn } from "@/lib/utils";

export type WheelPickerValue = WheelTypes.WheelPickerValue;
export type WheelPickerOption<T extends WheelPickerValue = string> = WheelTypes.WheelPickerOption<T>;
export type WheelPickerClassNames = WheelTypes.WheelPickerClassNames;
export type WheelPickerProps<T extends WheelPickerValue = string> = WheelTypes.WheelPickerProps<T>;

/**
 * The frame that holds one or more wheels side by side, such as hours and minutes. The selection band runs across all
 * of them, rounded at the outer ends only.
 */
export function WheelPickerWrapper({ className, ...props }: ComponentProps<typeof Wheel.WheelPickerWrapper>) {
  return (
    <Wheel.WheelPickerWrapper
      className={cn(
        "w-56 rounded-card border border-line bg-surface px-1 shadow-card",
        "*:data-rwp:first:*:data-rwp-highlight-wrapper:rounded-s-control",
        "*:data-rwp:last:*:data-rwp-highlight-wrapper:rounded-e-control",
        className,
      )}
      {...props}
    />
  );
}

/**
 * An iOS-style wheel for picking one value from a list: drag, flick or scroll it and it settles on an option with
 * inertia, optionally looping forever. Arrow keys, Home and End work once it has focus. Put one or more inside a
 * WheelPickerWrapper.
 */
export function WheelPicker<T extends WheelPickerValue = string>({ classNames, ...props }: WheelPickerProps<T>) {
  return (
    <Wheel.WheelPicker
      classNames={{
        optionItem: cn("text-ink-3 data-disabled:opacity-40", classNames?.optionItem),
        highlightWrapper: cn(
          "bg-inset text-ink data-rwp-focused:inset-ring-2 data-rwp-focused:inset-ring-accent",
          classNames?.highlightWrapper,
        ),
        highlightItem: cn("data-disabled:opacity-40", classNames?.highlightItem),
      }}
      {...props}
    />
  );
}

export default WheelPicker;
