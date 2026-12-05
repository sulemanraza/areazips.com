/** Columns and notes of the bulk distance export (writers are shared). */

import { LABELS } from "@/lib/data/country";
import type { DistanceRow } from "@/lib/search/distance-bulk";
import { fromMiles } from "@/lib/search/geo";
import { DATA_CREDITS } from "@/lib/site";
import type { ExcelTable } from "./export-excel";

export const DISTANCE_EXPORT_HEADER: readonly string[] = [
  `${LABELS.postalCode} (from)`,
  `${LABELS.postalCode} (to)`,
  `${LABELS.place} (to)`,
  `${LABELS.region} (to)`,
  "Miles",
  "Km",
  "Direction",
];
const WIDTHS = [16, 16, 22, 10, 10, 10, 12];
/** ZIP columns are text in Excel (leading zeros stay). */
const TEXT_COLUMNS = [0, 1];

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Rows that have a distance, in list order (lines with a problem are left out). */
export function distanceExportRows(
  rows: readonly DistanceRow[],
): (string | number)[][] {
  return rows.flatMap((r) =>
    r.miles === null || !r.toRecord
      ? []
      : [
          [
            r.from!,
            r.to!,
            r.toRecord.city,
            r.toRecord.state,
            round2(r.miles),
            round2(fromMiles(r.miles, "km")),
            r.direction ?? "",
          ],
        ],
  );
}

/** The whole Excel table with its About notes. */
export function distanceExportTable(
  rows: readonly DistanceRow[],
  date: Date,
): ExcelTable {
  const body = distanceExportRows(rows);
  const problems = rows.length - body.length;
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return {
    header: DISTANCE_EXPORT_HEADER,
    rows: body,
    widths: WIDTHS,
    textColumns: TEXT_COLUMNS,
    notes: [
      `Made with the AreaZips ZIP code distance tool (areazips.com/zip-code-distance/) on ${day}.`,
      "Distances are straight-line (great-circle) between ZIP code locations, not driving distances.",
      "ZIP location: Census 2020 ZCTA internal point; PO Box / unique ZIPs: GeoNames point.",
      problems
        ? `${problems} line(s) with a problem are not in this file (see the table on the page).`
        : "Every line had a result.",
      DATA_CREDITS,
      "AreaZips is not affiliated with or endorsed by the USPS. ZIP Code is a trademark of the USPS.",
    ],
  };
}
