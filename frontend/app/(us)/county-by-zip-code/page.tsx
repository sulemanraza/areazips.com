import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Cta } from "@/components/layout/Cta";
import { PageIntro } from "@/components/layout/PageIntro";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";

const meta = PAGE_META.county;
export const metadata = pageMetadata(meta);

// Step 3 adds the single + bulk county lookup, county cards and FAQ.
export default function CountyByZipCodePage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "County by ZIP code" }]}
      />
      <PageIntro
        title="County by ZIP code: "
        highlight="find the county for any ZIP"
        lead="Type a ZIP code to see its county, county FIPS code and state. When a ZIP crosses a county line, we show how much of it is in each county. Paste a list to look up many ZIP codes at once."
      />
      <Cta
        id="cta"
        title="Want the counties around a place?"
        highlight="Draw a radius and see them all."
        href="/#tool"
        label="Open the radius tool"
      />
      <JsonLd
        data={webApplicationJsonLd(
          "AreaZips county by ZIP code lookup",
          meta.path,
        )}
      />
    </>
  );
}
