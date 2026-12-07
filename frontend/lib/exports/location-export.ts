/**
 * Exports of a state / city page's ZIP list: columns, About notes, file name.
 * Always every column (the table may hide some); writers are shared.
 */

import { sharePercent } from "@/lib/us/county-shares";
import { LABELS } from "@/lib/data/country";
import type { LocRow } from "@/lib/search/location-list";
import { DATA_CREDITS, ZCTA_NOTE } from "@/lib/site";
import { EXPORT_DISCLAIMER, exportDay, TYPE_LABEL } from "./export-rows";

/** Header row; the last column names the center ("Miles from Houston"). */
export function locationHeader(centerLabel: string | null): string[] {
  return [
    LABELS.postalCode,
    "Type",
    LABELS.place,
    LABELS.region,
    LABELS.subregion,
    LABELS.subregionCode,
    "County address share (HUD, split ZIPs)",
    "Other counties (HUD)",
    "Land area (sq mi)",
    "ZCTA population estimate",
    ...(centerLabel ? [`Miles from ${centerLabel} (straight line)`] : []),
  ];
}

/** Column widths (characters) for Excel, in header order. */
export const LOCATION_WIDTHS: readonly number[] = [
  10, 16, 22, 7, 24, 12, 18, 34, 16, 24, 22,
];

/** One row as cells in header order (ZIP stays text; empty = no value). */
export function locationCells(
  r: LocRow,
  state: string,
  withMiles: boolean,
): (string | number)[] {
  return [
    r.zip,
    TYPE_LABEL[r.type],
    r.city,
    state,
    r.county,
    r.countyFips,
    r.share === null ? "" : sharePercent(r.share),
    r.others,
    r.landSqMi ?? "",
    r.pop ?? "",
    ...(withMiles ? [r.miles ?? ""] : []),
  ];
}

/** Lines of the Excel "About" sheet. */
export function locationNotes(p: {
  page: string;
  path: string;
  filter: string;
  acsLabel: string;
  hudVersion: string;
  center: string | null;
  date: Date;
}): string[] {
  return [
    `Made with AreaZips (areazips.com${p.path}) on ${exportDay(p.date)}.`,
    `ZIP codes: ${p.page}${p.filter ? ` – filtered: ${p.filter}` : ""}.`,
    ZCTA_NOTE,
    "Land area is the 2020 ZCTA land area (area ZIPs only).",
    `Population is the ${p.acsLabel} ZCTA estimate (area ZIPs only).`,
    `County shares are the share of addresses from the HUD-USPS ZIP–County file (${p.hudVersion}), only for ZIPs in more than one county.`,
    ...(p.center
      ? [`Miles are straight-line distances from ${p.center}.`]
      : []),
    "PO Box and unique ZIPs have no area; their location is approximate.",
    DATA_CREDITS,
    EXPORT_DISCLAIMER,
  ];
}

/** File name without extension: areazips-tx-zip-codes, areazips-tx-houston-zip-codes. */
export function locationFileBase(state: string, slug?: string): string {
  return `areazips-${state}${slug ? `-${slug}` : ""}-zip-codes`;
}
