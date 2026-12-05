import Link from "next/link";
import { JsonLd } from "@/components/ui/JsonLd";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { Icon } from "@/components/ui/Icon";
import { mapFaq } from "@/components/zip-map/content";
import { ZipCodeMapTool } from "@/components/zip-map/ZipCodeMapTool";
import {
  HowToRead,
  MapHero,
  StateMaps,
} from "@/components/zip-map/ZipMapSections";
import { acsLabel, stateNameMap, totalZipCount } from "@/lib/data/build-data";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";

const meta = PAGE_META.zipMap;
export const metadata = pageMetadata(meta);

export default function ZipCodeMapPage() {
  const acs = acsLabel();
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "ZIP code map", path: meta.path },
        ]}
      />
      <MapHero />
      <ZipCodeMapTool acsLabel={acs} stateNames={stateNameMap()} />
      <p className="dnote">
        <Icon name="info" size={16} />
        <span>
          Map shapes are Census 2020 ZCTAs, not official USPS delivery areas.
          Population is the {acs} ZCTA estimate. PO Box and unique ZIPs are
          points from GeoNames. <Link href="/data-sources/">Data sources</Link>
        </span>
      </p>
      <AdSlot index={1} size="banner" />
      <HowToRead />
      <StateMaps />
      <AdSlot index={2} />
      <Faq
        id="faq"
        title="ZIP code map questions"
        items={mapFaq(totalZipCount(), acs)}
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
