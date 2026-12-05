import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/layout/PageIntro";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.home);

// Step 2 adds the radius tool (id="tool"), home sections, FAQ and CTA.
export default function HomePage() {
  return (
    <>
      <PageIntro
        isHome
        title="Every ZIP code inside any radius, "
        highlight="mapped in one click."
        lead="Draw up to 3 rings, add up to 10 center points, or paste a list of ZIP codes. See the city, county, population and distance for each ZIP, then export to Excel, CSV, KML or GeoJSON."
      />
      <section id="tool" aria-label="ZIP radius tool" />
      <JsonLd
        data={webApplicationJsonLd(
          "AreaZips ZIP code radius tool",
          PAGE_META.home.path,
        )}
      />
    </>
  );
}
