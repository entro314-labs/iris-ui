import { items } from "@/site/catalog";
import { DocsHeader, Footer } from "@/site/chrome";
import { docsNav } from "@/site/nav";
import { DocsSidebar } from "@/site/sidebar";

/**
 * Catalogue, component pages and brand book share the header and a sidebar of every page. The footer only shows below
 * `lg`, where the sidebar folds into a drawer; beside the sidebar it would only repeat its links.
 */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const blocks = items.filter((item) => item.meta.kind === "block").map((item) => item.name);
  return (
    <>
      <DocsHeader blocks={blocks} />
      <div className="mx-auto max-w-[1320px] lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
        <DocsSidebar sections={docsNav()} />
        <div className="min-w-0">{children}</div>
      </div>
      <div className="lg:hidden">
        <Footer />
      </div>
    </>
  );
}
