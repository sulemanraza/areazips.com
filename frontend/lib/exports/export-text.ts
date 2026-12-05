/**
 * Text exports of the radius results: CSV, copy lists, ad platform lists,
 * KML and GeoJSON. Pure functions (string in, string out) so they are tested.
 */

import type { Polygon } from "@/lib/search/geo";
import {
  exportCells,
  exportHeader,
  type ExportRow,
  type ShapeLookup,
} from "./export-rows";
import type { Unit } from "@/lib/search/geo";
import { DATA_CREDITS, ZCTA_NOTE } from "@/lib/site";

/** Characters that make a spreadsheet read a cell as a formula (OWASP CSV injection). */
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * Make a text cell safe to open in Excel / Sheets: a leading = + - @ (or tab / CR)
 * gets a ' in front, so it is shown as text and never run as a formula.
 * Numbers are left alone (a negative number is not a formula).
 */
export function safeCell(value: string | number): string | number {
  if (typeof value === "number") return value;
  return FORMULA_START.test(value) ? `'${value}` : value;
}

function csvField(value: string | number): string {
  const s = String(safeCell(value));
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV with a header row, CRLF line ends and a UTF-8 BOM (so Excel shows "é" right).
 * Note: Excel may still drop leading zeros when it opens a CSV – the .xlsx keeps them.
 */
export function toCsv(rows: readonly ExportRow[], unit: Unit): string {
  return cellsToCsv(exportHeader(unit), rows.map(exportCells));
}

/** CSV of any table: header row + cell rows (same quoting, BOM and formula guard). */
export function cellsToCsv(
  header: readonly string[],
  rows: readonly (readonly (string | number)[])[],
): string {
  const lines = [header, ...rows];
  return `﻿${lines.map((l) => l.map(csvField).join(",")).join("\r\n")}\r\n`;
}

/** "77002, 77003, 77004" */
export function commaList(rows: readonly { zip: string }[]): string {
  return rows.map((r) => r.zip).join(", ");
}

/** One ZIP per line. */
export function lineList(rows: readonly { zip: string }[]): string {
  return rows.map((r) => r.zip).join("\n");
}

/** Only area ZIPs: PO Box / unique ZIPs are not places people live, so ads leave them out. */
export function adRows(rows: readonly ExportRow[]): ExportRow[] {
  return rows.filter((r) => r.type === "Area");
}

/**
 * Google Ads "Add locations in bulk": one location per line, a ZIP with its
 * state's full name ("94103, California" is Google's own example). Google
 * takes up to 1,000 lines per paste (support.google.com/google-ads/answer/1722043).
 */
export function googleAdsList(
  rows: readonly ExportRow[],
  stateName: (code: string) => string,
): string {
  return adRows(rows)
    .map((r) => `${r.zip}, ${stateName(r.state)}`)
    .join("\n");
}

/** How many paste batches of `size` a list needs (at least 1). */
export function batchCount(length: number, size: number): number {
  return Math.max(1, Math.ceil(length / size));
}

/** Batch `index` (0-based) of a list cut into pieces of `size`. */
export function batchSlice<T>(
  items: readonly T[],
  size: number,
  index: number,
): T[] {
  return items.slice(index * size, (index + 1) * size);
}

/** Meta Ads Manager: plain area ZIPs, one per line, with "United States" chosen as the country. */
export function metaAdsList(rows: readonly ExportRow[]): string {
  return lineList(adRows(rows));
}

function xml(text: string): string {
  return text.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c] ?? c,
  );
}

/** Round coordinates to 5 decimals (~1 m): smaller files, same look. */
const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

function kmlRing(ring: readonly [number, number][]): string {
  const coords = ring.map(([x, y]) => `${round5(x)},${round5(y)}`).join(" ");
  return `<LinearRing><coordinates>${coords}</coordinates></LinearRing>`;
}

function kmlGeometry(r: ExportRow, polys: readonly Polygon[] | undefined) {
  if (!polys?.length) {
    return `<Point><coordinates>${round5(r.lng)},${round5(r.lat)}</coordinates></Point>`;
  }
  const parts = polys.map(([outer, ...holes]) => {
    const inner = holes
      .map((h) => `<innerBoundaryIs>${kmlRing(h)}</innerBoundaryIs>`)
      .join("");
    return `<Polygon><outerBoundaryIs>${kmlRing(outer)}</outerBoundaryIs>${inner}</Polygon>`;
  });
  return parts.length > 1
    ? `<MultiGeometry>${parts.join("")}</MultiGeometry>`
    : parts[0];
}

/** KML for Google Earth / My Maps: ZIP shapes (or points for PO Box ZIPs). */
export function toKml(
  rows: readonly ExportRow[],
  shapes: ShapeLookup,
  unit: Unit,
  title: string,
): string {
  const marks = rows.map((r) => {
    const desc = `${r.city}, ${r.state} · ${r.county} · ${r.type} · ${r.distance} ${unit}`;
    return `<Placemark><name>${r.zip}</name><description>${xml(desc)}</description>${kmlGeometry(r, shapes?.get(r.zip))}</Placemark>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>',
    `<name>${xml(title)}</name>`,
    `<description>${xml(`${ZCTA_NOTE} ${DATA_CREDITS} Made with AreaZips (areazips.com).`)}</description>`,
    ...marks,
    "</Document></kml>",
    "",
  ].join("\n");
}

type Geometry =
  | { type: "Point"; coordinates: [number, number] }
  | { type: "Polygon"; coordinates: [number, number][][] }
  | { type: "MultiPolygon"; coordinates: [number, number][][][] };

function geoGeometry(
  r: ExportRow,
  polys: readonly Polygon[] | undefined,
): Geometry {
  if (!polys?.length) {
    return { type: "Point", coordinates: [round5(r.lng), round5(r.lat)] };
  }
  const coords = polys.map((poly) =>
    poly.map((ring) =>
      ring.map(([x, y]) => [round5(x), round5(y)] as [number, number]),
    ),
  );
  return coords.length === 1
    ? { type: "Polygon", coordinates: coords[0] }
    : { type: "MultiPolygon", coordinates: coords };
}

/** GeoJSON FeatureCollection (RFC 7946, lng/lat) with one feature per ZIP. */
export function toGeoJson(
  rows: readonly ExportRow[],
  shapes: ShapeLookup,
  unit: Unit,
): string {
  return JSON.stringify({
    type: "FeatureCollection",
    features: rows.map((r) => ({
      type: "Feature",
      properties: {
        zip: r.zip,
        type: r.type,
        city: r.city,
        state: r.state,
        county: r.county,
        county_fips: r.countyFips,
        distance: r.distance,
        unit,
        nearest_center: r.center,
        population: r.population,
      },
      geometry: geoGeometry(r, shapes?.get(r.zip)),
    })),
  });
}
