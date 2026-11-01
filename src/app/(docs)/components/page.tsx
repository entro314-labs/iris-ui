import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/components/copy-button/copy-button";
import { GROUP_NOTES, GROUPS, changedItems, groupSlug, items } from "@/site/catalog";
import { ItemTile } from "@/site/item-tile";
import { baseUrl, installCommand } from "@/site/urls";
import { ui } from "@/site/ui";

export const metadata: Metadata = {
  title: "Components",
  description: "Every Iris UI component and block, with live previews and shadcn install commands.",
};

function Command({ value }: { value: string }) {
  return (
    <div className={ui.command}>
      <code>{value}</code>
      <CopyButton value={value} iconOnly label="Copy command" />
    </div>
  );
}

/** A pill in the jump row: a section's name and how many items it holds. */
function Jump({
  href,
  label,
  count,
  accent = false,
}: {
  href: string;
  label: string;
  count?: number;
  accent?: boolean;
}) {
  return (
    <Link href={href} className={cn(ui.jump, accent && ui.jumpAccent)}>
      {label}
      {count !== undefined && <span className={ui.jumpCount}>{count}</span>}
    </Link>
  );
}

export default function ComponentsIndex() {
  const groups = GROUPS.map((group) => ({ group, list: items.filter((item) => item.meta.group === group) })).filter(
    (g) => g.list.length,
  );
  const foundation = items.filter((item) => !item.meta.group);
  const changed = changedItems();
  const added = changed.filter((item) => item.meta.status === "new");
  const updated = changed.filter((item) => item.meta.status === "updated");
  // Counted from the groups the page lists, so the lede and the section counts agree.
  const blocks = groups.find(({ group }) => group === "Blocks")?.list.length ?? 0;
  const components = groups.reduce((sum, { list }) => sum + list.length, 0) - blocks;
  const registriesJson = JSON.stringify({ registries: { "@iris": `${baseUrl}/r/{name}.json` } }, null, 2);
  return (
    <main className={ui.main}>
      <p className={ui.eyebrow}>Catalogue</p>
      <h1 className={ui.title}>Components and blocks</h1>
      <p className={ui.lede}>
        {components} components and {blocks} blocks on one token set. Each page has a live preview in both themes, its
        guidelines and the command that installs it. New here? <Link href="#install">Install in three steps</Link>.
      </p>

      <nav aria-label="Catalogue sections" className={ui.jumps}>
        {changed.length > 0 && <Jump href="#new" label="What's new" count={changed.length} accent />}
        {groups.map(({ group, list }) => (
          <Jump key={group} href={`#${groupSlug(group)}`} label={group} count={list.length} />
        ))}
        <Jump href="#install" label="Install" />
      </nav>

      {changed.length > 0 && (
        <section id="new" className={ui.section}>
          <h2>What&apos;s new</h2>
          <p className={ui.sectionNote}>
            {added.length} new {added.length === 1 ? "item" : "items"} and {updated.length} updated in this release.
          </p>
          {added.length > 0 && (
            <>
              <h3 className={ui.subhead}>New</h3>
              <div className={ui.grid}>
                {added.map((item) => (
                  <ItemTile key={item.name} item={item} />
                ))}
              </div>
            </>
          )}
          {updated.length > 0 && (
            <>
              <h3 className={ui.subhead}>Updated, with what changed</h3>
              <div className={ui.grid}>
                {updated.map((item) => (
                  <ItemTile key={item.name} item={item} showChanges />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {groups.map(({ group, list }) => (
        <section key={group} id={groupSlug(group)} className={ui.section}>
          <h2>
            {group} <span className={ui.count}>{list.length}</span>
          </h2>
          {GROUP_NOTES[group] && <p className={ui.sectionNote}>{GROUP_NOTES[group]}</p>}
          <div className={ui.grid}>
            {list.map((item) => (
              <ItemTile key={item.name} item={item} />
            ))}
          </div>
        </section>
      ))}

      <section id="foundation" className={ui.section}>
        <h2>
          Foundation and variants <span className={ui.count}>{foundation.length}</span>
        </h2>
        <p className={ui.sectionNote}>The tokens and theme every item needs, shared helpers, and layout variants.</p>
        <div className={ui.grid}>
          {foundation.map((item) => (
            <ItemTile key={item.name} item={item} />
          ))}
        </div>
      </section>

      <section id="install" className={ui.section}>
        <h2>Install</h2>
        <ol className={ui.steps}>
          <li>
            <p>
              In a project set up for shadcn (<code>npx shadcn@latest init</code>), add the foundation: tokens, fonts
              and focus rules.
            </p>
            <Command value={installCommand("foundation")} />
          </li>
          <li>
            <p>
              Import it once from your global stylesheet, after Tailwind v4. It brings the tokens, the fonts and the
              Tailwind theme every component is styled with.
            </p>
            <pre
              className={ui.code}
            >{`@import "tailwindcss";\n@import "./components/iris/styles/foundation.css";`}</pre>
          </li>
          <li>
            <p>
              Add any component by its URL, or register the namespace in <code>components.json</code> and use{" "}
              <code>@iris/&lt;name&gt;</code>.
            </p>
            <Command value={installCommand("split-button")} />
            <pre className={`${ui.code} mt-2`}>{registriesJson}</pre>
          </li>
          <li>
            <p>
              Iris UI&apos;s <code>--accent</code> token shares its name with shadcn&apos;s default theme. If the
              project keeps shadcn&apos;s theme, import <code>foundation.css</code> after it so Iris UI&apos;s value
              wins, or remove shadcn&apos;s <code>--accent</code>.
            </p>
          </li>
          <li>
            <p>
              Set <code>data-theme=&quot;dark&quot;</code> on <code>&lt;html&gt;</code> for dark mode; every token has a
              tuned dark value.
            </p>
          </li>
        </ol>
      </section>
    </main>
  );
}
