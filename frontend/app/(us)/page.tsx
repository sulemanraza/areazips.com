import { JsonLd } from "@/components/ui/JsonLd";
import { ToolNote } from "@/components/ui/ToolNote";
import { AdSlot } from "@/components/ui/AdSlot";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { homeFaq } from "@/components/home/content";
import { HomeHero } from "@/components/home/HomeHero";
import { Features, ToolLinks, UseCases } from "@/components/home/HomeSections";
import { NearMe } from "@/components/home/NearMe";
import { RadiusTool } from "@/components/radius/RadiusTool";
import { acsLabel, stateNameMap, totalZipCount } from "@/lib/data/build-data";
import { FEATURES } from "@/components/home/content";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.home);

export default function HomePage() {
  const acs = acsLabel();
  return (
    <>
      <HomeHero zipCount={totalZipCount()} />
      <RadiusTool acsLabel={acs} stateNames={stateNameMap()} />
      <ToolNote />
      <AdSlot index={1} size="banner" />
      <Features />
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
          {
            description: PAGE_META.home.description,
            featureList: FEATURES.map((f) => f.title),
          },
        )}
      />
    </>
  );
}
