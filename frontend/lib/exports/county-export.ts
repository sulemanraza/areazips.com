/** Columns and notes of the bulk county export (writers are shared). */

import { LABELS } from "@/lib/data/country";
import type { StateCountySplits } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import { countyAnswer, othersText, sharePercent } from "@/lib/us/county-shares";
import { DATA_CREDITS } from "@/lib/site";
import type { ExcelTable } from "./export-excel";
import { EXPORT_DISCLAIMER, exportDay, TYPE_LABEL } from "./export-rows";

/** One looked-up ZIP of the bulk list (record null = not in the data). */
export type CountyExportInput = {
  zip: string;
  record: ZipRecord | null;
  splits: StateCountySplits | null;
};

export const COUNTY_EXPORT_HEADER: readonly string[] = [
  LABELS.postalCode,
  LABELS.place,
  LABELS.region,
  LABELS.subregion,
  LABELS.subregionCode,
  "Address share %",
  "Other counties",
];
const WIDTHS = [12, 22, 8, 26, 12, 16, 44];
/** ZIP and county FIPS are text in Excel (leading zeros stay: 02108, 06037). */
const TEXT_COLUMNS = [0, 4];

/** Rows of the ZIPs that were found, in list order. Share in % with one decimal ("" = not in the HUD file). */
export function countyExportRows(
  rows: readonly CountyExportInput[],
): (string | number)[][] {
  return rows.flatMap((r) => {
    if (!r.record) return [];
    const a = countyAnswer(r.record, r.splits?.zips.get(r.record.zip) ?? null);
    return [
      [
        r.zip,
        r.record.city,
        r.record.state,
        a.county.name,
        a.county.fips,
        a.share === null ? "" : sharePercent(a.share),
        othersText(a.others),
      ],
    ];
  });
}

/** HUD file versions and state notes (Connecticut) of the states in the list. */
function sourceNotes(rows: readonly CountyExportInput[]): string[] {
  const files = new Set(rows.flatMap((r) => (r.splits ? [r.splits] : [])));
  const versions = [...new Set([...files].map((f) => f.hudVersion))].sort();
  const notes = [
    ...new Set([...files].flatMap((f) => (f.note ? [f.note] : []))),
  ];
  return [
    `Address share: HUD-USPS ZIP–County crosswalk${versions.length ? ` (${versions.join(", ")})` : ""}, share of all addresses. Main county = largest address share.`,
    "Land shares (not in this file) come from the Census 2020 ZCTA–county relationship file; see the page.",
    ...notes,
  ];
}

/** The whole Excel table with its About notes. */
export function countyExportTable(
  rows: readonly CountyExportInput[],
  invalid: number,
  date: Date,
): ExcelTable {
  const body = countyExportRows(rows);
  const missing = rows.length - body.length + invalid;
  const day = exportDay(date);
  return {
    header: COUNTY_EXPORT_HEADER,
    rows: body,
    widths: WIDTHS,
    textColumns: TEXT_COLUMNS,
    notes: [
      `Made with the AreaZips county by ZIP code tool (areazips.com/county-by-zip-code/) on ${day}.`,
      ...sourceNotes(rows),
      missing
        ? `${missing} entr${missing === 1 ? "y" : "ies"} not found or not a ZIP code are not in this file (see the table on the page).`
        : "Every ZIP code was found.",
      DATA_CREDITS,
      EXPORT_DISCLAIMER,
    ],
  };
}

/** Columns of the "Other ZIPs in this county" list export. */
export const COUNTY_ZIPS_HEADER: readonly string[] = [
  LABELS.postalCode,
  "Type",
  LABELS.place,
  LABELS.region,
  LABELS.subregion,
  LABELS.subregionCode,
];

/** The ZIP codes of one county (main county = largest address share) as an Excel table. */
export function countyZipsExportTable(
  county: { name: string; fips: string },
  zips: readonly ZipRecord[],
  date: Date,
): ExcelTable {
  return {
    header: COUNTY_ZIPS_HEADER,
    rows: zips.map((z) => [
      z.zip,
      TYPE_LABEL[z.type],
      z.city,
      z.state,
      county.name,
      county.fips,
    ]),
    widths: [12, 16, 22, 8, 26, 12],
    textColumns: [0, 5],
    notes: [
      `Made with the AreaZips county by ZIP code tool (areazips.com/county-by-zip-code/) on ${exportDay(date)}.`,
      `ZIP codes whose main county is ${county.name} (FIPS ${county.fips}): the county with the largest share of the ZIP's addresses (HUD-USPS ZIP–County crosswalk); for ZIPs not in that file, the GeoNames county or the county with the largest land part.`,
      "A ZIP code can reach into other counties too; the page shows its address shares.",
      DATA_CREDITS,
      EXPORT_DISCLAIMER,
    ],
  };
}
