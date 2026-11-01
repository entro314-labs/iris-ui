import type { MetadataRoute } from "next";
import { baseUrl } from "@/site/urls";

/** Everything may be crawled except the bare card previews; the sitemap lists the pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/preview/" },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
