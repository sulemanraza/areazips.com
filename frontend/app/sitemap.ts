import type { MetadataRoute } from "next";
import { dataDate } from "@/lib/data/build-data";
import { absoluteUrl } from "@/lib/seo";
import { indexablePaths } from "@/lib/site-pages";

export const dynamic = "force-static";

/** sitemap.xml: launch URLs only; lastmod = the date the data was built. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = dataDate();
  return indexablePaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified,
  }));
}
