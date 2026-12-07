import { renderOgImage } from "@/components/og/OgImage";
import { ogImages } from "@/lib/og/og-pages";

// Made once at build time (static export): one PNG file per name.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  // "default" is served as /og-image.png (app/og-image.png/route.tsx).
  return [...ogImages().keys()]
    .filter((name) => name !== "default")
    .map((name) => ({ name: `${name}.png` }));
}

/** /og/{name}.png – the page's Open Graph image (title text on the brand template). */
export async function GET(
  _req: Request,
  { params }: RouteContext<"/og/[name]">,
) {
  const { name } = await params;
  const text = ogImages().get(name.replace(/\.png$/, ""));
  if (!text) return new Response("Not found", { status: 404 });
  return renderOgImage(text);
}
