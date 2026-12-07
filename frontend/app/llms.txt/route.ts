import { dataUpdated, totalZipCount } from "@/lib/data/build-data";
import { llmsText } from "@/lib/llms";
import { launchLocationPages } from "@/lib/site-pages";

// Written once at build time (static export → out/llms.txt).
export const dynamic = "force-static";

/** /llms.txt – a short guide to the site for AI answer engines. */
export function GET() {
  const places = launchLocationPages().filter((p) => !p.noindex);
  const body = llmsText({
    totalZips: totalZipCount(),
    updated: dataUpdated(),
    places,
  });
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
