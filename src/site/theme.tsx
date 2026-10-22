"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const KEY = "arcade-theme";

/**
 * Runs before first paint (see the root layout): `?theme=` (preview frames) wins, then the stored choice, then the
 * system setting. Sets `data-theme` on <html>, which every Arcade token reads.
 */
export const themeScript = `try{var q=new URLSearchParams(location.search).get("theme"),t=q||localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

/** The theme currently set on <html>, kept in sync when another control changes it. */
export function useTheme(): [Theme, (next: Theme) => void] {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme === "dark" ? "dark" : "light");
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  const set = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage can be blocked (private windows); the choice then lasts for this page only.
    }
  };
  return [theme, set];
}
