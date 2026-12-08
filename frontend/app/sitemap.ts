import type { MetadataRoute } from "next";
import { dataDate } from "@/lib/data/build-data";
import { absoluteUrl } from "@/lib/seo";
import { indexablePaths, lastModifiedOf } from "@/lib/site-pages";

export const dynamic = "force-static";

/** sitemap.xml: launch URLs only; lastmod = data day, text pages their own date. */
export default function sitemap(): MetadataRoute.Sitemap {
  const dataDay = dataDate();
  return indexablePaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified: lastModifiedOf(path, dataDay),
  }));
}
