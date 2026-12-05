import { JsonLd } from "@/components/JsonLd";
import { AdSlot } from "@/components/layout/AdSlot";
import { Cta } from "@/components/layout/Cta";
import { Faq } from "@/components/layout/Faq";
import { Icon } from "@/components/Icon";
import { homeFaq } from "@/components/home/content";
import { HomeHero } from "@/components/home/HomeHero";
import { Features, ToolLinks, UseCases } from "@/components/home/HomeSections";
import { NearMe } from "@/components/home/NearMe";
import { RadiusTool } from "@/components/radius/RadiusTool";
import { acsLabel, stateNameMap, totalZipCount } from "@/lib/build-data";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import Link from "next/link";

export const metadata = pageMetadata(PAGE_META.home);

export default function HomePage() {
  const acs = acsLabel();
  return (
    <>
      <HomeHero zipCount={totalZipCount()} />
      <RadiusTool acsLabel={acs} stateNames={stateNameMap()} />
      <p className="dnote">
        <Icon name="info" size={16} />
        <span>
          Map shapes are Census 2020 ZCTAs, not official USPS delivery areas.
          Distances are straight-line. Population is the {acs} ZCTA estimate.{" "}
          <Link href="/data-sources/">Data sources</Link>
        </span>
      </p>
      <AdSlot index={1} size="banner" />
      <Features />
      {/* TODO(launch): <Comparison /> (components/home/Comparison.tsx) stays hidden until its competitor claims are checked. */}
      <NearMe />
      <UseCases />
      <ToolLinks />
      <AdSlot index={2} />
      <Faq
        id="faq"
        title="Frequently asked questions"
        items={homeFaq(acs)}
        withSchema
      />
      <Cta
        id="cta-title"
        title="Map your next territory"
        highlight="in a few clicks."
        href="/#tool"
        label="Start mapping ZIPs"
      />
      <JsonLd
        data={webApplicationJsonLd(
          "AreaZips ZIP code radius tool",
          PAGE_META.home.path,
        )}
      />
    </>
  );
}
