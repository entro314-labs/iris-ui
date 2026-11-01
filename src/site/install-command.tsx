"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/components/copy-button/copy-button";
import { ui } from "./ui";

const MANAGERS = [
  { id: "pnpm", run: "pnpm dlx" },
  { id: "npm", run: "npx" },
  { id: "yarn", run: "yarn dlx" },
  { id: "bun", run: "bunx --bun" },
] as const;
type Manager = (typeof MANAGERS)[number]["id"];

const KEY = "iris-package-manager";
const EVENT = "iris-package-manager";
const isManager = (value: unknown): value is Manager => MANAGERS.some((manager) => manager.id === value);

/** The chosen package manager, shared by every install command on the site and remembered in this browser. */
const subscribe = (notify: () => void) => {
  window.addEventListener(EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(EVENT, notify);
    window.removeEventListener("storage", notify);
  };
};
const read = (): Manager => {
  try {
    const stored = localStorage.getItem(KEY);
    return isManager(stored) ? stored : "npm";
  } catch {
    return "npm"; // Storage blocked (private mode, site data off): npm is the default anyway.
  }
};
const choose = (manager: Manager) => {
  try {
    localStorage.setItem(KEY, manager);
  } catch {
    // Not remembered when storage is blocked; the choice still applies on this page.
  }
  window.dispatchEvent(new Event(EVENT));
};

/**
 * A shadcn install command with a pnpm, npm, yarn and bun switch. The choice changes every install command on the
 * page and is remembered in this browser; the server renders npm.
 */
export function InstallCommand({ url, className }: { url: string; className?: string }) {
  const manager = useSyncExternalStore(subscribe, read, () => "npm" as Manager);
  const run = MANAGERS.find((entry) => entry.id === manager)?.run ?? "npx";
  const command = `${run} shadcn@latest add ${url}`;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div role="group" aria-label="Package manager" className="flex gap-1">
        {MANAGERS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={entry.id === manager}
            onClick={() => choose(entry.id)}
            className="h-6 cursor-pointer rounded-button border-0 bg-transparent px-2.5 font-code text-[12px] text-ink-3 transition-colors duration-fast ease-standard hover:text-ink aria-pressed:bg-inset aria-pressed:text-ink aria-pressed:shadow-hairline motion-reduce:transition-none"
          >
            {entry.id}
          </button>
        ))}
      </div>
      <div className={ui.command}>
        <code>{command}</code>
        <CopyButton value={command} iconOnly label="Copy command" />
      </div>
    </div>
  );
}
