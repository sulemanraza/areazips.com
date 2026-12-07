import { renderOgImage } from "@/components/og/OgImage";
import { ogImages } from "@/lib/og/og-pages";

export const dynamic = "force-static";

/** /og-image.png – the default Open Graph image (home, hub, text pages). */
export function GET() {
  return renderOgImage(ogImages().get("default")!);
}
