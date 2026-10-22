import { notFound } from "next/navigation";
import { cardNames, readCard } from "@/site/catalog";
import { PreviewScript } from "@/site/preview-script";

export const dynamicParams = false;

export function generateStaticParams() {
  return cardNames().map((card) => ({ card }));
}

export async function generateMetadata({ params }: { params: Promise<{ card: string }> }) {
  const { card } = await params;
  return { title: `${card} preview`, robots: { index: false } };
}

/** One design-system card, rendered alone so it can sit in an iframe on the component pages. */
export default async function Preview({ params }: { params: Promise<{ card: string }> }) {
  const { card } = await params;
  const html = readCard(card, "preview.html");
  if (!html) notFound();
  const style = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
  const body = /<body[^>]*>([\s\S]*?)<\/body>/.exec(html)?.[1] ?? "";
  const code = [...body.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
  const markup = body.replace(/<script>[\s\S]*?<\/script>/g, "");
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: style }} />
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      {code && <PreviewScript code={code} />}
    </>
  );
}
