import Link from "next/link";
import { PageIntro } from "@/components/layout/PageIntro";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { Icon } from "@/components/ui/Icon";
import { StateNote } from "@/components/us/StateNote";
import type { Crumb } from "@/lib/json-ld";
import { radiusLink } from "@/lib/search/tool-links";
import { roundPoint } from "@/lib/search/geo";
import type { LocationPage } from "@/lib/us/location-page";
import { AnswerBox, FactCards } from "./LocationFacts";
import { CARD_LIMITS, CountyCards } from "./CountyCards";
import { NearbySection, PlacesSection, UpdatedLine } from "./LocationSections";
import { LocationTool } from "./LocationTool";
import type { LocationToolData } from "./types";

/** Radius of the CTA's prefilled radius search (miles). */
const CTA_RADIUS_MI = { state: 25, city: 10 } as const;

/** The plain data the page's tool needs (no FAQ, places …). */
function toolData(p: LocationPage): LocationToolData {
  return {
    kind: p.kind,
    state: p.state,
    stateName: p.stateName,
    slug: p.slug,
    name: p.name,
    place: p.place,
    path: p.path,
    center: p.center,
    members: p.members,
    countyOptions: p.countyOptions,
    boroughs: p.summary.boroughs,
    firstRows: p.firstRows,
    totals: p.totals,
    downtownZip: p.summary.downtown?.zip ?? null,
    acsLabel: p.summary.acsLabel,
    hudVersion: p.summary.hudVersion,
  };
}

/**
 * A state or city page: H1, answer box, facts, tool (map + list), notes,
 * by county, cities / nearby, FAQ (+ FAQPage schema), updated line, CTA.
 */
export function LocationPageView({
  page: p,
  crumbs,
  updated,
}: {
  page: LocationPage;
  crumbs: readonly Crumb[];
  updated: string;
}) {
  const s = p.summary;
  const c = p.center;
  const ctaCenter = c ? roundPoint(c) : null;
  return (
    <>
      <Breadcrumbs crumbs={crumbs} />
      <PageIntro
        title={`${p.place} ZIP codes: `}
        highlight="map and full list"
      />
      <AnswerBox s={s} />
      <FactCards s={s} />
      <LocationTool d={toolData(p)} />
      <p className="dnote">
        <Icon name="info" size={16} />
        <span>
          Map shapes are Census 2020 ZCTAs, not official USPS delivery areas.
          Population is the {s.acsLabel} ZCTA estimate. County shares are from
          the HUD-USPS ZIP–County file ({s.hudVersion}). Distances are straight
          lines. <Link href="/data-sources/">Data sources</Link>
        </span>
      </p>
      <StateNote note={p.note} />
      <AdSlot index={1} size="banner" />
      <CountyCards
        name={p.name}
        groups={s.groups}
        boroughs={s.boroughs}
        limits={CARD_LIMITS[p.kind]}
      />
      {p.kind === "state" ? (
        <PlacesSection
          state={p.state}
          name={p.name}
          cityPages={p.cityPages}
          places={p.places}
        />
      ) : (
        <NearbySection
          name={p.name}
          centerLabel={c?.label ?? p.name}
          places={p.places}
        />
      )}
      <AdSlot index={2} />
      <Faq
        id="faq"
        title={`${p.name} ZIP code questions`}
        items={p.faq}
        withSchema
      />
      <UpdatedLine updated={updated} rule={p.rule} />
      <Cta
        id="cta"
        title={
          p.kind === "city"
            ? `ZIP codes within a radius of ${p.name}?`
            : `ZIP codes around ${c ? c.label : `a ${p.name} city`}?`
        }
        highlight="Open the radius tool."
        href={
          ctaCenter
            ? radiusLink(
                `${ctaCenter.lat}, ${ctaCenter.lng}`,
                CTA_RADIUS_MI[p.kind],
              )
            : "/#tool"
        }
        label={`ZIP codes near ${c?.pin ?? p.name}`}
      />
    </>
  );
}
