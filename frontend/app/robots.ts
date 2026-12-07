import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { ANSWER_CRAWLERS, ROBOTS_DISALLOW } from "@/lib/site";

export const dynamic = "force-static";

/**
 * robots.txt: everyone may crawl the pages, nobody the raw data files. A
 * crawler with its own group ignores "*", so every group repeats the Disallow.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ROBOTS_DISALLOW },
      {
        userAgent: [...ANSWER_CRAWLERS],
        allow: "/",
        disallow: ROBOTS_DISALLOW,
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
