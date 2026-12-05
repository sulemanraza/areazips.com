import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Cta } from "@/components/layout/Cta";
import { PageIntro } from "@/components/layout/PageIntro";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";

const meta = PAGE_META.distance;
export const metadata = pageMetadata(meta);

// Step 3 adds the single + bulk distance tool, examples and FAQ.
export default function ZipCodeDistancePage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "ZIP code distance" }]}
      />
      <PageIntro
        title="ZIP code distance calculator: "
        highlight="miles between two ZIP codes"
        lead="Enter two ZIP codes to see the straight-line distance in miles and kilometers, the direction, and both places on a map. Or paste a list and get every distance at once, ready for Excel."
      />
      <Cta
        id="cta"
        title="Need every ZIP code within a distance?"
        highlight="Use the radius tool."
        href="/#tool"
        label="Open the radius tool"
      />
      <JsonLd
        data={webApplicationJsonLd(
          "AreaZips ZIP code distance calculator",
          meta.path,
        )}
      />
    </>
  );
}
