import type { AnchorHTMLAttributes } from "react";
export default function Link({
  href,
  prefetch,
  replace,
  scroll,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string | { pathname?: string };
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
}) {
  return <a href={typeof href === "string" ? href : href.pathname} {...rest} />;
}
