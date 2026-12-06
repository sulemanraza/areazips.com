/**
 * The rows every export is made from: the included ZIPs of the current tab
 * (after the state filter), nearest first, with plain-English columns.
 * Pure logic so all export formats share one source and can be tested.
 */

import { LABELS } from "@/lib/data/country";
import { fromMiles, type Polygon, type Unit } from "@/lib/search/geo";
import {
  INCLUSION_MODE_TITLES,
  type InclusionMode,
  type ZipHit,
} from "@/lib/search/inclusion";
import { DATA_CREDITS, ZCTA_NOTE } from "@/lib/site";

export type ExportRow = {
  zip: string;
  /** "Area" or "PO Box / unique". */
  type: string;
  city: string;
  state: string;
  county: string;
  countyFips: string;
  /** Distance in the export unit, one decimal. */
  distance: number;
  /** The center field text this ZIP is nearest to, e.g. "77002". */
  center: string;
  /** ACS ZCTA population estimate (area ZIPs only; null = none published). */
  population: number | null;
  lat: number;
  lng: number;
};

/** What was searched, for file names and the notes in the files. */
export type ExportContext = {
  /** Center field texts in resolved order (hit.centerIndex points here). */
  centers: readonly string[];
  /** Ring values in the search unit, smallest first. */
  rings: readonly number[];
  unit: Unit;
  mode: InclusionMode;
  /** e.g. "ACS 5-year 2020–2024". */
  acsLabel: string;
};

export const TYPE_LABEL = { area: "Area", po: "PO Box / unique" } as const;

/** Included hits as export rows, nearest first (ties by ZIP). */
export function buildExportRows(
  hits: readonly ZipHit[],
  excluded: ReadonlySet<string>,
  ctx: Pick<ExportContext, "centers" | "unit">,
): ExportRow[] {
  return hits
    .filter((h) => !excluded.has(h.zip.zip))
    .sort((a, b) => a.miles - b.miles || a.zip.zip.localeCompare(b.zip.zip))
    .map(({ zip: z, miles, centerIndex }) => ({
      zip: z.zip,
      type: TYPE_LABEL[z.type],
      city: z.city,
      state: z.state,
      county: z.county,
      countyFips: z.countyFips,
      distance: Math.round(fromMiles(miles, ctx.unit) * 10) / 10,
      center: ctx.centers[centerIndex] ?? "",
      population: z.type === "area" ? z.pop : null,
      lat: z.lat,
      lng: z.lng,
    }));
}

/** Column titles shared by CSV and Excel. */
export function exportHeader(unit: Unit): string[] {
  return [
    LABELS.postalCode,
    "Type",
    LABELS.place,
    LABELS.region,
    LABELS.subregion,
    LABELS.subregionCode,
    `Distance (${unit})`,
    "Nearest center",
    "ZCTA population estimate",
  ];
}

/** One row as cells in header order (numbers stay numbers, missing = ""). */
export function exportCells(r: ExportRow): (string | number)[] {
  return [
    r.zip,
    r.type,
    r.city,
    r.state,
    r.county,
    r.countyFips,
    r.distance,
    r.center,
    r.population ?? "",
  ];
}

/** The user's own calendar day as YYYY-MM-DD (toISOString would give the UTC day). */
export function exportDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Last line of every export's notes. */
export const EXPORT_DISCLAIMER =
  "AreaZips is not affiliated with or endorsed by the USPS. ZIP Code is a trademark of the USPS.";

/** Lines for the "About" sheet / file notes: what was searched and where the data is from. */
export function exportNotes(ctx: ExportContext, date: Date): string[] {
  const rings = ctx.rings.map((r) => `${r} ${ctx.unit}`).join(", ");
  const day = exportDay(date);
  return [
    `Made with AreaZips (areazips.com) on ${day}.`,
    `Centers: ${ctx.centers.join("; ")}. Rings: ${rings}. Mode: ${INCLUSION_MODE_TITLES[ctx.mode]}.`,
    ZCTA_NOTE,
    "Distances are straight-line from the nearest center to each ZIP location.",
    `Population is the ${ctx.acsLabel} ZCTA estimate (area ZIPs only).`,
    "PO Box and unique ZIPs have no area; their location is approximate.",
    DATA_CREDITS,
    EXPORT_DISCLAIMER,
  ];
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * File name like areazips-77002-10mi.xlsx (UX-RULES §4). A city center gives
 * "austin-tx"; a map point (numbers) gives "area". PO tab adds "-po-box".
 */
export function exportFileName(
  ctx: Pick<ExportContext, "centers" | "rings" | "unit">,
  ext: string,
  tab: "area" | "po" = "area",
): string {
  const first = ctx.centers[0]?.trim() ?? "";
  const name = /^[a-z]/i.test(first) ? slug(first) : first;
  const where = /^\d{5}$/.test(name) || /^[a-z]/.test(name) ? name : "area";
  const radius = ctx.rings.length
    ? `-${ctx.rings[ctx.rings.length - 1]}${ctx.unit}`
    : "";
  return `areazips-${where}${radius}${tab === "po" ? "-po-box" : ""}.${ext}`;
}

/** ZIP → polygons, when shapes are loaded (KML / GeoJSON use points otherwise). */
export type ShapeLookup = ReadonlyMap<string, readonly Polygon[]> | null;
