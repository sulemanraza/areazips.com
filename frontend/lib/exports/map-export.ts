/**
 * Exports of the ZIP code map's "ZIPs in view" list: columns, notes, file name.
 * The writers (CSV, Excel, copy lists) are shared with the radius tool.
 */

import { LABELS } from "@/lib/data/country";
import type { ZipRecord } from "@/lib/search/inclusion";
import { DATA_CREDITS, ZCTA_NOTE } from "@/lib/site";
import { TYPE_LABEL } from "./export-rows";

export const MAP_EXPORT_HEADER: readonly string[] = [
  LABELS.postalCode,
  "Type",
  LABELS.place,
  LABELS.region,
  LABELS.subregion,
  LABELS.subregionCode,
  "Land area (sq mi)",
  "ZCTA population estimate",
];
/** Column widths (characters) for Excel, in header order. */
export const MAP_EXPORT_WIDTHS: readonly number[] = [
  10, 16, 22, 7, 24, 12, 16, 24,
];

/** ZIPs sorted by code (the export order). */
export function sortByZip(zips: readonly ZipRecord[]): ZipRecord[] {
  return [...zips].sort((a, b) => a.zip.localeCompare(b.zip));
}

/** One ZIP as cells in header order (area and population only for area ZIPs). */
export function mapExportCells(z: ZipRecord): (string | number)[] {
  const area = z.type === "area";
  return [
    z.zip,
    TYPE_LABEL[z.type],
    z.city,
    z.state,
    z.county,
    z.countyFips,
    area && z.landSqMi !== null ? z.landSqMi : "",
    area && z.pop !== null ? z.pop : "",
  ];
}

/** Lines for the Excel "About" sheet. */
export function mapExportNotes(
  where: string,
  acsLabel: string,
  date: Date,
): string[] {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return [
    `Made with the AreaZips ZIP code map (areazips.com/zip-code-map/) on ${day}.`,
    `ZIP codes in view: ${where}.`,
    ZCTA_NOTE,
    "Land area is the 2020 ZCTA land area (area ZIPs only).",
    `Population is the ${acsLabel} ZCTA estimate (area ZIPs only).`,
    "PO Box and unique ZIPs have no area; their location is approximate.",
    DATA_CREDITS,
    "AreaZips is not affiliated with or endorsed by the USPS. ZIP Code is a trademark of the USPS.",
  ];
}

/** File name like areazips-zip-map-tx.xlsx (state on screen, or "us"). */
export function mapExportFileName(state: string | null, ext: string): string {
  return `areazips-zip-map-${state ?? "us"}.${ext}`;
}
