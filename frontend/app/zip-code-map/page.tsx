import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Cta } from "@/components/layout/Cta";
import { PageIntro } from "@/components/layout/PageIntro";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";

const meta = PAGE_META.zipMap;
export const metadata = pageMetadata(meta);

// Step 3 adds the map tool, "how to read the map", state cards and FAQ.
export default function ZipCodeMapPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "ZIP code map" }]}
      />
      <PageIntro
        title="US ZIP code map: "
        highlight="search and explore ZIP code boundaries"
        lead="Find any ZIP code, city or county on the map. Click a ZIP to see its city, county, land area and population, color the map by population, and download the ZIP codes you are looking at."
      />
      <Cta
        id="cta"
        title="Need the ZIP codes around one place?"
        highlight="Draw a radius instead."
        href="/#tool"
        label="Open the radius tool"
      />
      <JsonLd
        data={webApplicationJsonLd("AreaZips US ZIP code map", meta.path)}
      />
    </>
  );
}
