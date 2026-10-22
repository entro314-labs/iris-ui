"use client";

import { SiteFooter } from "@/registry/blocks/site-footer/site-footer";
import { SiteHeader } from "@/registry/blocks/site-header/site-header";
import { useTheme } from "./theme";

const NAV = [
  { value: "components", label: "Components", href: "/components" },
  { value: "blocks", label: "Blocks", href: "/components#blocks" },
  { value: "registry", label: "Install", href: "/components#install" },
  { value: "brand", label: "Brand book", href: "/brand" },
];

export function Header({ current }: { current?: string }) {
  const [theme, setTheme] = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <SiteHeader
      variant="simple"
      brand={{ name: "Arcade", href: "/" }}
      items={NAV}
      current={current}
      secondaryAction={{ label: other === "dark" ? "Dark mode" : "Light mode", onClick: () => setTheme(other) }}
      primaryAction={{ label: "Browse components", href: "/components" }}
    />
  );
}

export function Footer() {
  return (
    <SiteFooter
      variant="columns"
      brand={{ name: "Arcade", href: "/" }}
      tagline="Interface pieces for products that think out loud."
      year={2026}
      columns={[
        { title: "Library", links: [{ label: "Components", href: "/components" }, { label: "Blocks", href: "/components#blocks" }, { label: "Registry", href: "/r/registry.json" }] },
        { title: "Guides", links: [{ label: "Brand book", href: "/brand" }, { label: "Install", href: "/components#install" }] },
        { title: "Upstream", links: [{ label: "beautiful-ui", href: "https://github.com/slev12397/beautiful-ui", external: true }, { label: "arc-library", href: "https://github.com/kuratlielia/arc-library", external: true }] },
      ]}
      legal={[{ label: "MIT license", href: "https://opensource.org/license/mit" }]}
      socials={[]}
      status={null}
      newsletter={null}
    />
  );
}
