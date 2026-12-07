import { ToolNote } from "@/components/ui/ToolNote";
import { JsonLd } from "@/components/ui/JsonLd";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { distanceFaq } from "@/components/distance/content";
import {
  DistanceExampleTable,
  DistanceHero,
  DistanceUses,
} from "@/components/distance/DistanceSections";
import { DistanceTool } from "@/components/distance/DistanceTool";
import { distanceExample } from "@/lib/data/build-examples";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { formatCount } from "@/lib/search/totals";
import {
  BULK_LIMIT,
  DEFAULT_CENTER_QUERY,
  DISTANCE_EXAMPLE_ROWS,
} from "@/lib/site";

const meta = PAGE_META.distance;
export const metadata = pageMetadata(meta);

export default function ZipCodeDistancePage() {
  const example = distanceExample(DEFAULT_CENTER_QUERY, DISTANCE_EXAMPLE_ROWS);
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "ZIP code distance", path: meta.path },
        ]}
      />
      <DistanceHero bulkLimit={formatCount(BULK_LIMIT)} />
      <DistanceTool />
      <ToolNote />
      <AdSlot index={1} size="banner" />
      {example ? <DistanceExampleTable ex={example} /> : null}
      <DistanceUses />
      <AdSlot index={2} />
      <Faq
        id="faq"
        title="ZIP code distance questions"
        items={distanceFaq(BULK_LIMIT)}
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
