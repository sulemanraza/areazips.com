"use client";

import { CountyShareBars } from "@/components/us/CountyShareBars";
import { Icon } from "@/components/ui/Icon";
import { distanceLink, mapLink, radiusLink } from "@/lib/search/tool-links";
import { MAP_RADIUS_LINK_MILES } from "@/lib/site";
import {
  formatShare,
  othersText,
  type CountyAnswer,
} from "@/lib/us/county-shares";
import type { CountyResult as Result } from "./useCountyTool";

/** "Mostly – 61.7% of addresses. The rest is in Fort Bend County." */
function shareLine(a: CountyAnswer): string {
  if (a.share === null)
    return "Not in the HUD address file: county from the ZIP’s location.";
  if (!a.others.length) return "The whole ZIP code is in one county.";
  return `Mostly – ${formatShare(a.share)} of addresses. The rest is in ${a.others.map((c) => c.name).join(", ")}.`;
}

/** Copy text: "77083: Harris County, TX (FIPS 48201), 61.7% of addresses; Fort Bend County (38.3%)." */
export function countyResultText(
  zip: string,
  state: string,
  a: CountyAnswer,
): string {
  const share =
    a.share === null ? "" : `, ${formatShare(a.share)} of addresses`;
  const rest = a.others.length ? `; ${othersText(a.others)}` : "";
  return `${zip}: ${a.county.name}, ${state} (FIPS ${a.county.fips})${share}${rest}. Source: HUD-USPS ZIP–County crosswalk via areazips.com`;
}

type Props = {
  result: Result;
  status: string;
  stateName: string;
};

/** Main county (big), FIPS + state, the two share lists, links. */
export function CountyResult({ result, status, stateName }: Props) {
  if (!result) {
    return (
      <div className="resultbox" data-status={status}>
        <div className="detail-empty">
          <Icon name="county" size={34} />
          <b>Enter a ZIP code</b>
          <span>to see its county, county FIPS code and state.</span>
        </div>
      </div>
    );
  }
  const z = result.record;
  const split = result.splits.zips.get(z.zip) ?? null;
  const a = result.answer;
  return (
    <div
      className="resultbox countybox"
      data-status={status}
      data-zip={z.zip}
      data-fips={a.county.fips}
      aria-live="polite"
    >
      <p className="cap">ZIP code {z.zip} is in</p>
      <p className="big big-name">
        {a.county.name}
        <small>{z.state}</small>
      </p>
      <p className="sub" data-split={a.others.length ? "yes" : "no"}>
        {shareLine(a)}
      </p>
      {/* dup: only the county FIPS and the ZIP (both in the stats bar) may go
          when space is short; the state, city and PO Box label always stay. */}
      <div className="ends">
        <div>
          <i className="dup">County FIPS</i>
          <b className="fips dup">{a.county.fips}</b>
          <span>
            {stateName} (state FIPS {a.county.fips.slice(0, 2)})
          </span>
        </div>
        <div>
          <i className="dup">ZIP code</i>
          <b className="dup">{z.zip}</b>
          <span>
            {z.city}, {z.state}
            {z.type === "po" ? " · PO Box / unique" : ""}
          </span>
        </div>
      </div>
      <CountyShareBars
        zip={z.zip}
        isPo={z.type === "po"}
        split={split}
        hudVersion={result.splits.hudVersion}
        note={result.splits.note}
      />
      {/* Compact links: short text; the rest of the sentence for screen readers and on hover. */}
      <div className="dact dact-row">
        <a
          className="btn sm btn-brand"
          href={mapLink(z.zip)}
          title={`See ${z.zip} on the ZIP code map`}
        >
          <Icon name="map" size={15} />
          ZIP map
          <span className="sr-only">: see {z.zip} on the ZIP code map</span>
        </a>
        <a
          className="btn sm"
          href={radiusLink(z.zip)}
          title={`ZIP codes within ${MAP_RADIUS_LINK_MILES} miles of ${z.zip}`}
        >
          <Icon name="radius" size={15} />
          {MAP_RADIUS_LINK_MILES} mi radius
          <span className="sr-only">: ZIP codes near {z.zip}</span>
        </a>
        <a
          className="btn sm"
          href={distanceLink(z.zip)}
          title={`Distance from ${z.zip} to another ZIP`}
        >
          <Icon name="distance" size={15} />
          Distance
          <span className="sr-only"> from {z.zip} to another ZIP</span>
        </a>
      </div>
    </div>
  );
}
