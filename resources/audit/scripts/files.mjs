// Checks of downloaded files (Excel, CSV, KML, GeoJSON, PNG).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire("g:/Websites/03 - Tools_website/areazips.com/frontend/package.json");
const { unzipSync, strFromU8 } = require("fflate");

/** Excel: first column cells and whether ZIPs are stored as text with leading zeros. */
export function excel(path) {
  const files = unzipSync(new Uint8Array(readFileSync(path)));
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  const shared = files["xl/sharedStrings.xml"] ? [...strFromU8(files["xl/sharedStrings.xml"]).matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((m) => m[1]) : [];
  const cells = [...sheet.matchAll(/<c r="A(\d+)"([^>]*)>(.*?)<\/c>/g)].map((m) => {
    const t = /t="(\w+)"/.exec(m[2])?.[1] ?? "n";
    const v = /<v>([^<]*)<\/v>/.exec(m[3])?.[1] ?? /<t[^>]*>([^<]*)<\/t>/.exec(m[3])?.[1] ?? "";
    return { t, v: t === "s" ? shared[+v] : v };
  });
  const sheets = Object.keys(files).filter((f) => /worksheets\/sheet\d+\.xml$/.test(f)).length;
  return { rows: cells.length, sheets, header: cells[0]?.v, first: cells.slice(1, 4).map((c) => `${c.v}(${c.t})`), numericZips: cells.slice(1).filter((c) => c.t === "n").length, leadingZero: cells.slice(1).filter((c) => /^0\d{4}$/.test(c.v)).length };
}
export function csv(path) {
  const t = readFileSync(path, "utf8");
  const lines = t.trim().split(/\r?\n/);
  return { rows: lines.length, header: lines[0].slice(0, 120), first: lines[1]?.slice(0, 80), bom: t.charCodeAt(0) === 0xfeff, leadingZero: lines.filter((l) => /^"?0\d{4}/.test(l)).length };
}
export function kml(path) {
  const t = readFileSync(path, "utf8");
  return { placemarks: (t.match(/<Placemark/g) || []).length, polygons: (t.match(/<Polygon/g) || []).length, points: (t.match(/<Point/g) || []).length, wellFormed: t.trim().endsWith("</kml>") };
}
export function geojson(path) {
  const j = JSON.parse(readFileSync(path, "utf8"));
  const types = {};
  for (const f of j.features ?? []) types[f.geometry?.type ?? "null"] = (types[f.geometry?.type ?? "null"] ?? 0) + 1;
  return { type: j.type, features: j.features?.length, types, props: Object.keys(j.features?.[0]?.properties ?? {}).join(",") };
}
export function png(path) {
  const b = readFileSync(path);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), kb: Math.round(b.length / 1024), sig: b.slice(1, 4).toString() };
}
