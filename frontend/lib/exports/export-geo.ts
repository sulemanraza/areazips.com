/**
 * KML and GeoJSON of any ZIP list: the shape where it is loaded, else the ZIP
 * location as a point. Used by the radius tool and the ZIP code map.
 */

import type { Polygon } from "@/lib/search/geo";
import { DATA_CREDITS, ZCTA_NOTE } from "@/lib/site";
import type { ShapeLookup } from "./export-rows";

/** One ZIP for KML / GeoJSON: where it is, a description and its properties. */
export type GeoItem = {
  zip: string;
  lat: number;
  lng: number;
  description: string;
  properties: Record<string, string | number | null>;
};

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

function kmlGeometry(r: GeoItem, polys: readonly Polygon[] | undefined) {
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

/** KML document for Google Earth / My Maps (shapes, or points for PO Box ZIPs). */
export function itemsToKml(
  items: readonly GeoItem[],
  shapes: ShapeLookup,
  title: string,
): string {
  const marks = items.map(
    (r) =>
      `<Placemark><name>${r.zip}</name><description>${xml(r.description)}</description>${kmlGeometry(r, shapes?.get(r.zip))}</Placemark>`,
  );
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
  r: GeoItem,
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
export function itemsToGeoJson(
  items: readonly GeoItem[],
  shapes: ShapeLookup,
): string {
  return JSON.stringify({
    type: "FeatureCollection",
    features: items.map((r) => ({
      type: "Feature",
      properties: r.properties,
      geometry: geoGeometry(r, shapes?.get(r.zip)),
    })),
  });
}
