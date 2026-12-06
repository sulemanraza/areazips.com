"use client";

import { useMemo } from "react";
import { CountyShareBars } from "@/components/us/CountyShareBars";
import { Icon } from "@/components/ui/Icon";
import { formatCount } from "@/lib/search/totals";
import { distanceLink, mapLink, radiusLink } from "@/lib/search/tool-links";
import { COUNTY_OTHER_ZIPS_MAX, MAP_RADIUS_LINK_MILES } from "@/lib/site";
import {
  formatShare,
  othersText,
  zipsInCounty,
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
  onPickZip: (zip: string) => void;
  onCopy: (text: string) => void;
};

/** Main county (big), FIPS + state, the two share lists, other ZIPs, links. */
export function CountyResult({
  result,
  status,
  stateName,
  onPickZip,
  onCopy,
}: Props) {
  // The whole state's ZIP list is filtered and sorted: once per result, not on every map hover.
  const others = useMemo(
    () =>
      result
        ? zipsInCounty(
            result.stateZips,
            result.answer.county.fips,
            result.record.zip,
          )
        : [],
    [result],
  );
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
  const shown = others.slice(0, COUNTY_OTHER_ZIPS_MAX);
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
      <div className="ends">
        <div>
          <i>County FIPS</i>
          <b className="fips">{a.county.fips}</b>
          <span>
            {stateName} (state FIPS {a.county.fips.slice(0, 2)})
          </span>
        </div>
        <div>
          <i>ZIP code</i>
          <b>{z.zip}</b>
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
      {others.length ? (
        <div className="nb other-zips">
          <h3 className="shares-title">
            Other ZIP codes in {a.county.name}{" "}
            <span>{formatCount(others.length)}</span>
          </h3>
          <ul
            className="ziplist"
            aria-label={`Other ZIP codes in ${a.county.name}`}
          >
            {shown.map((o) => (
              <li key={o.zip}>
                <a
                  href={`?zip=${o.zip}`}
                  data-zip={o.zip}
                  onClick={(e) => {
                    e.preventDefault();
                    onPickZip(o.zip);
                  }}
                >
                  {o.zip}
                </a>
              </li>
            ))}
          </ul>
          {others.length > shown.length ? (
            <p className="hint more-zips">
              and {formatCount(others.length - shown.length)} more (main county
              only)
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="dact">
        <a className="btn btn-brand" href={mapLink(z.zip)}>
          <Icon name="map" size={16} />
          See {z.zip} on the ZIP code map
        </a>
        <a className="btn" href={radiusLink(z.zip)}>
          <Icon name="radius" size={16} />
          ZIP codes within {MAP_RADIUS_LINK_MILES} miles of {z.zip}
        </a>
        <a className="btn" href={distanceLink(z.zip)}>
          <Icon name="distance" size={16} />
          Distance from {z.zip} to another ZIP
        </a>
        <button
          type="button"
          className="btn"
          onClick={() => onCopy(countyResultText(z.zip, z.state, a))}
        >
          <Icon name="copy" size={16} />
          Copy result
        </button>
      </div>
    </div>
  );
}
