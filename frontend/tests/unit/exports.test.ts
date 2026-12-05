/** Every export format of the radius tool, incl. leading-zero ZIPs (MA, CT, NJ). */
import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import type { Polygon } from "@/lib/search/geo";
import type { ZipHit, ZipRecord } from "@/lib/search/inclusion";
import {
  buildExportRows,
  exportFileName,
  exportNotes,
  type ExportContext,
} from "@/lib/exports/export-rows";
import {
  batchCount,
  batchSlice,
  commaList,
  googleAdsList,
  lineList,
  metaAdsList,
  safeCell,
  toCsv,
  toGeoJson,
  toKml,
} from "@/lib/exports/export-text";
import { excelSheets, makeExcelBlob } from "@/lib/exports/export-excel";

function zip(z: Partial<ZipRecord> & { zip: string }): ZipRecord {
  return {
    type: "area",
    state: "MA",
    city: "Agawam",
    countyFips: "25013",
    county: "Hampden County",
    lat: 42.06,
    lng: -72.61,
    landSqMi: 11.6,
    pop: 17000,
    ...z,
  };
}
const hit = (z: ZipRecord, miles: number, centerIndex = 0): ZipHit => ({
  zip: z,
  miles,
  centerIndex,
  ringIndex: 0,
});

const MA = hit(zip({ zip: "01001" }), 2.04);
const CT = hit(
  zip({
    zip: "06001",
    state: "CT",
    city: "Avon",
    county: "Hartford County",
    countyFips: "09003",
  }),
  0.5,
);
const NJ = hit(
  zip({
    zip: "07030",
    state: "NJ",
    city: "Hoboken",
    county: "Hudson County",
    countyFips: "34017",
  }),
  7.25,
  1,
);
const PO = hit(
  zip({ zip: "01004", type: "po", city: "Amherst", pop: null }),
  3.5,
);
const EVIL = hit(
  zip({
    zip: "02108",
    city: '=HYPERLINK("http://x","y")',
    county: '+Bad, "County"',
  }),
  9,
);

const ctx: ExportContext = {
  centers: ["01001", "Hoboken, NJ"],
  rings: [5, 10],
  unit: "mi",
  mode: "center",
  acsLabel: "ACS 5-year 2020–2024",
};
const all = [MA, CT, NJ, PO, EVIL];
const rows = buildExportRows(all, new Set(["02108"]), ctx);

describe("buildExportRows", () => {
  it("drops excluded ZIPs, sorts nearest first, keeps ZIPs as text", () => {
    expect(rows.map((r) => r.zip)).toEqual([
      "06001",
      "01001",
      "01004",
      "07030",
    ]);
    expect(typeof rows[0].zip).toBe("string");
  });
  it("rounds distance in the unit and names the nearest center", () => {
    const nj = rows.find((r) => r.zip === "07030")!;
    expect(nj.distance).toBe(7.3);
    expect(nj.center).toBe("Hoboken, NJ");
    const km = buildExportRows([MA], new Set(), { ...ctx, unit: "km" });
    expect(km[0].distance).toBe(3.3);
  });
  it("labels PO Box ZIPs and leaves their population empty", () => {
    const po = rows.find((r) => r.zip === "01004")!;
    expect(po.type).toBe("PO Box / unique");
    expect(po.population).toBeNull();
  });
});

describe("safeCell (formula injection)", () => {
  it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"])("guards %j", (v) => {
    expect(safeCell(v)).toBe(`'${v}`);
  });
  it("leaves normal text and numbers alone", () => {
    expect(safeCell("Agawam")).toBe("Agawam");
    expect(safeCell("01001")).toBe("01001");
    expect(safeCell(-3)).toBe(-3);
  });
});

describe("CSV", () => {
  const csv = toCsv(buildExportRows(all, new Set(), ctx), "mi");
  const lines = csv.slice(1).trimEnd().split("\r\n");
  it("has a BOM, header and CRLF lines", () => {
    expect(csv.startsWith("﻿ZIP code,Type,City,State,County")).toBe(true);
    expect(lines).toHaveLength(6);
  });
  it("keeps leading zeros", () => {
    expect(
      lines[2].startsWith(
        "01001,Area,Agawam,MA,Hampden County,25013,2,01001,17000",
      ),
    ).toBe(true);
    expect(csv).toContain("\r\n06001,");
    expect(csv).toContain("\r\n07030,");
  });
  it("quotes commas / quotes and neutralizes formulas", () => {
    const evil = lines.find((l) => l.startsWith("02108"))!;
    expect(evil).toContain(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(evil).toContain(`"'+Bad, ""County"""`);
  });
});

describe("copy lists and ad lists", () => {
  it("comma and line lists", () => {
    expect(commaList(rows)).toBe("06001, 01001, 01004, 07030");
    expect(lineList(rows)).toBe("06001\n01001\n01004\n07030");
  });
  it("Google Ads: 'ZIP, State' per line, no PO Box", () => {
    const names: Record<string, string> = {
      ma: "Massachusetts",
      ct: "Connecticut",
      nj: "New Jersey",
    };
    expect(googleAdsList(rows, (c) => names[c.toLowerCase()])).toBe(
      "06001, Connecticut\n01001, Massachusetts\n07030, New Jersey",
    );
  });
  it("Meta Ads: plain area ZIPs, no PO Box", () => {
    expect(metaAdsList(rows)).toBe("06001\n01001\n07030");
  });
});

const square: Polygon = [
  [
    [-72.6, 42.0],
    [-72.5, 42.0],
    [-72.5, 42.1],
    [-72.6, 42.0],
  ],
  [
    [-72.58, 42.02],
    [-72.57, 42.02],
    [-72.57, 42.03],
    [-72.58, 42.02],
  ],
];
const shapes = new Map([["01001", [square]]]);

describe("KML", () => {
  const kml = toKml(
    buildExportRows(all, new Set(), ctx),
    shapes,
    "mi",
    "a & b",
  );
  it("is KML with escaped text", () => {
    expect(kml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(kml).toContain("<name>a &amp; b</name>");
    expect(kml).toContain("&quot;");
    expect(kml).not.toContain('=HYPERLINK("');
  });
  it("draws shapes with holes, points without a shape", () => {
    expect(kml).toContain("<Placemark><name>01001</name>");
    expect(kml).toMatch(/<outerBoundaryIs><LinearRing><coordinates>-72.6,42 /);
    expect(kml).toContain("<innerBoundaryIs>");
    expect(kml).toContain(
      "<Point><coordinates>-72.61,42.06</coordinates></Point>",
    );
  });
});

describe("GeoJSON", () => {
  const geo = JSON.parse(toGeoJson(rows, shapes, "mi"));
  it("is a FeatureCollection with ZIPs as strings", () => {
    expect(geo.type).toBe("FeatureCollection");
    expect(
      geo.features.map(
        (f: { properties: { zip: string } }) => f.properties.zip,
      ),
    ).toEqual(["06001", "01001", "01004", "07030"]);
  });
  it("uses Polygon for shapes and Point otherwise (lng, lat)", () => {
    const [ct, ma] = geo.features;
    expect(ma.geometry.type).toBe("Polygon");
    expect(ma.geometry.coordinates).toHaveLength(2);
    expect(ct.geometry).toEqual({
      type: "Point",
      coordinates: [-72.61, 42.06],
    });
  });
});

describe("file names and notes", () => {
  it("names files after the first center and largest ring", () => {
    expect(exportFileName(ctx, "xlsx")).toBe("areazips-01001-10mi.xlsx");
    expect(
      exportFileName({ ...ctx, centers: ["Austin, TX"] }, "csv", "po"),
    ).toBe("areazips-austin-tx-10mi-po-box.csv");
    expect(exportFileName({ ...ctx, centers: ["29.75, -95.36"] }, "kml")).toBe(
      "areazips-area-10mi.kml",
    );
  });
  it("notes say ZCTA, straight-line and the sources", () => {
    const text = exportNotes(ctx, new Date(2026, 11, 5, 23, 30)).join("\n");
    expect(text).toContain("2026-12-05");
    expect(text).toContain("not official USPS delivery areas");
    expect(text).toContain("straight-line");
    expect(text).toContain("ACS 5-year 2020–2024");
  });
});

describe("Excel (.xlsx)", () => {
  it("ZIP column cells are text with the @ format", () => {
    const [sheet, about] = excelSheets(rows, ctx, new Date());
    expect(sheet.sheet).toBe("ZIP codes");
    expect(about.sheet).toBe("About");
    const zipCell = sheet.data[2][0] as {
      type: unknown;
      value: string;
      format: string;
    };
    expect(zipCell).toMatchObject({
      type: String,
      value: "01001",
      format: "@",
    });
  });
  it("the real file stores 01001, 06001 and 07030 as text, not numbers", async () => {
    const blob = await makeExcelBlob(rows, ctx);
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    const sheetXml = strFromU8(files["xl/worksheets/sheet1.xml"]);
    const strings = strFromU8(
      files["xl/sharedStrings.xml"] ?? new Uint8Array(),
    );
    // Cell A3 (first data rows) must be a string cell (t="s" shared or t="inlineStr").
    const a3 = sheetXml.match(/<c r="A3"[^>]*>/)?.[0] ?? "";
    expect(a3).toMatch(/t="(s|inlineStr|str)"/);
    for (const z of ["01001", "06001", "07030"]) {
      expect(strings + sheetXml).toContain(`>${z}<`);
    }
    expect(Object.keys(files)).toContain("xl/worksheets/sheet2.xml");
  });
});

describe("Google Ads paste batches", () => {
  const list = Array.from({ length: 2345 }, (_, i) =>
    String(i).padStart(5, "0"),
  );
  it("counts batches of 1,000", () => {
    expect(batchCount(0, 1000)).toBe(1);
    expect(batchCount(1000, 1000)).toBe(1);
    expect(batchCount(1001, 1000)).toBe(2);
    expect(batchCount(2345, 1000)).toBe(3);
  });
  it("slices each batch, last one is the rest, nothing lost", () => {
    const parts = [0, 1, 2].map((i) => batchSlice(list, 1000, i));
    expect(parts.map((p) => p.length)).toEqual([1000, 1000, 345]);
    expect(parts.flat()).toEqual(list);
    expect(parts[1][0]).toBe("01000");
  });
});
