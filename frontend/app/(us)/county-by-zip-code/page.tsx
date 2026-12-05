import Link from "next/link";
import { JsonLd } from "@/components/ui/JsonLd";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { Icon } from "@/components/ui/Icon";
import { countyFaq } from "@/components/county/content";
import {
  CountyCards,
  CountyHero,
  WhySplit,
} from "@/components/county/CountySections";
import { CountyTool } from "@/components/county/CountyTool";
import { countyCard, hudVersionOf } from "@/lib/data/build-examples";
import { stateNameMap } from "@/lib/data/build-data";
import { webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { formatCount } from "@/lib/search/totals";
import { BULK_LIMIT, COUNTY_CARD_MAX_ZIPS, COUNTY_CARDS } from "@/lib/site";

const meta = PAGE_META.county;
export const metadata = pageMetadata(meta);

export default function CountyByZipCodePage() {
  const names = stateNameMap();
  const cards = COUNTY_CARDS.flatMap(({ fips, state }) => {
    const card = countyCard(
      fips,
      state,
      names[state] ?? state,
      COUNTY_CARD_MAX_ZIPS,
    );
    return card ? [{ ...card, state }] : [];
  });
  const hud = hudVersionOf(COUNTY_CARDS[0]?.state ?? "tx");
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "County by ZIP code", path: meta.path },
        ]}
      />
      <CountyHero bulkLimit={formatCount(BULK_LIMIT)} />
      <CountyTool stateNames={names} />
      <p className="dnote">
        <Icon name="info" size={16} />
        <span>
          “Address share” is from the HUD-USPS ZIP–County crosswalk ({hud}), the
          share of all addresses. “Land share” is from the Census 2020
          ZCTA–county relationship file. They measure different things, so the
          numbers can differ. <Link href="/data-sources/">Data sources</Link>
        </span>
      </p>
      <AdSlot index={1} size="banner" />
      {cards.length ? <CountyCards cards={cards} /> : null}
      <WhySplit />
      <AdSlot index={2} />
      <Faq
        id="faq"
        title="County by ZIP code questions"
        items={countyFaq(BULK_LIMIT, hud)}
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
