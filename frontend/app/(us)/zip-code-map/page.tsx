import { ToolNote } from "@/components/ui/ToolNote";
import { JsonLd } from "@/components/ui/JsonLd";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { mapFaq } from "@/components/zip-map/content";
import { ZipCodeMapTool } from "@/components/zip-map/ZipCodeMapTool";
import {
  HowToRead,
  MapHero,
  StateMaps,
} from "@/components/zip-map/ZipMapSections";
import {
  acsLabel,
  stateNameMap,
  totalZipCount,
  zipTypeCounts,
} from "@/lib/data/build-data";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { stripBold } from "@/lib/ui/bold-marks";
import { MAP_CHECKS } from "@/components/zip-map/content";
import { PAGE_META, pageMetadata } from "@/lib/seo";

const meta = PAGE_META.zipMap;
export const metadata = pageMetadata(meta);

export default function ZipCodeMapPage() {
  const acs = acsLabel();
  const counts = zipTypeCounts();
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "ZIP code map", path: meta.path },
        ]}
      />
      <MapHero area={counts.area} po={counts.po} />
      <ZipCodeMapTool acsLabel={acs} stateNames={stateNameMap()} />
      <ToolNote />
      <AdSlot index={1} size="banner" />
      <HowToRead />
      <StateMaps />
      <AdSlot index={2} />
      <Faq
        id="faq"
        title="ZIP code map questions"
        items={mapFaq(totalZipCount(), acs)}
        withSchema
      />
      <Cta
        id="cta"
        title="Need the ZIP codes around one place?"
        highlight="Draw a radius instead."
        href="/#tool"
        label="Open the radius tool"
      />
      <JsonLd
        data={webApplicationJsonLd("AreaZips US ZIP code map", meta.path, {
          description: meta.description,
          featureList: MAP_CHECKS.map(stripBold),
        })}
      />
    </>
  );
}
