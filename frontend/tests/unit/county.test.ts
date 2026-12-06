/** County by ZIP: main county + shares, export, county cards, map scene. */
import { describe, expect, it } from "vitest";
import type { StateCountySplits } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  countyAnswer,
  formatShare,
  othersText,
  zipsInCounty,
} from "@/lib/us/county-shares";
import {
  COUNTY_EXPORT_HEADER,
  countyExportRows,
  countyExportTable,
} from "@/lib/exports/county-export";
import { cellsToCsv } from "@/lib/exports/export-text";
import { countyCard, hudVersionOf } from "@/lib/data/build-examples";
import {
  shapePrefixes,
  countyBulkScene,
  countySingleScene,
} from "@/lib/map/county-scene";
import { categoryPaint } from "@/lib/map/map-paint";
import { minSpanBox } from "@/lib/map/map-scene";

const rec = (
  zip: string,
  fips: string,
  county: string,
  type: "area" | "po" = "area",
  state = "TX",
): ZipRecord => ({
  zip,
  type,
  state,
  city: "Houston",
  countyFips: fips,
  county,
  lat: 29.7 + Number(zip.slice(3)) / 1000,
  lng: -95.5,
  landSqMi: 1,
  pop: 100,
});
const HARRIS = { fips: "48201", name: "Harris County" };
const FORT_BEND = { fips: "48157", name: "Fort Bend County" };
const Z77083 = rec("77083", HARRIS.fips, HARRIS.name);
const SPLIT = {
  hud: [
    { ...HARRIS, share: 0.6173 },
    { ...FORT_BEND, share: 0.3827 },
  ],
  land: [
    { ...HARRIS, share: 0.5985 },
    { ...FORT_BEND, share: 0.4015 },
  ],
};
const splitsOf = (
  zips: [string, typeof SPLIT][],
  note: string | null = null,
): StateCountySplits => ({
  hudVersion: "2026 Q2",
  note,
  zips: new Map(zips),
});

describe("countyAnswer", () => {
  it("split ZIP 77083: main = largest HUD share, others listed", () => {
    const a = countyAnswer(Z77083, SPLIT);
    expect(a.county).toEqual(HARRIS);
    expect(a.share).toBe(0.6173);
    expect(a.others.map((c) => c.fips)).toEqual([FORT_BEND.fips]);
  });
  it("one-county ZIP: share 1, no others", () => {
    const a = countyAnswer(rec("77002", HARRIS.fips, HARRIS.name), {
      hud: [{ ...HARRIS, share: 1 }],
      land: [{ ...HARRIS, share: 1 }],
    });
    expect(a).toEqual({ county: HARRIS, share: 1, others: [] });
  });
  it("not in the HUD file: the ZIP's own county, no share", () => {
    expect(countyAnswer(Z77083, null)).toEqual({
      county: HARRIS,
      share: null,
      others: [],
    });
  });
});

describe("share texts", () => {
  it("formatShare: one decimal", () => {
    expect(formatShare(0.6173)).toBe("61.7%");
    expect(formatShare(1)).toBe("100.0%");
    expect(formatShare(0.0078)).toBe("0.8%");
  });
  it("othersText", () => {
    expect(othersText(SPLIT.hud.slice(1))).toBe("Fort Bend County (38.3%)");
    expect(othersText([])).toBe("");
  });
  it("zipsInCounty: main-county ZIPs except the ZIP, sorted", () => {
    const zips = [
      rec("77005", HARRIS.fips, ""),
      Z77083,
      rec("77001", HARRIS.fips, ""),
      rec("77469", FORT_BEND.fips, ""),
    ];
    expect(zipsInCounty(zips, HARRIS.fips, "77083").map((z) => z.zip)).toEqual([
      "77001",
      "77005",
    ]);
  });
});

describe("county export", () => {
  const ma = rec("02108", "25025", "Suffolk County", "area", "MA");
  const la = rec("90210", "06037", "Los Angeles County", "area", "CA");
  const rows = [
    { zip: "77083", record: Z77083, splits: splitsOf([["77083", SPLIT]]) },
    { zip: "02108", record: ma, splits: splitsOf([]) },
    {
      zip: "90210",
      record: la,
      splits: splitsOf([
        [
          "90210",
          {
            hud: [{ fips: "06037", name: "Los Angeles County", share: 1 }],
            land: [],
          },
        ],
      ]),
    },
    { zip: "99999", record: null, splits: null },
  ];
  it("one row per found ZIP: share in %, other counties", () => {
    expect(countyExportRows(rows)).toEqual([
      [
        "77083",
        "Houston",
        "TX",
        "Harris County",
        "48201",
        61.7,
        "Fort Bend County (38.3%)",
      ],
      ["02108", "Houston", "MA", "Suffolk County", "25025", "", ""],
      ["90210", "Houston", "CA", "Los Angeles County", "06037", 100, ""],
    ]);
  });
  it("ZIP and FIPS columns are text (leading zeros), notes name sources + missing", () => {
    const t = countyExportTable(rows, 2, new Date(2026, 11, 5));
    expect(t.header).toEqual(COUNTY_EXPORT_HEADER);
    expect(t.textColumns).toEqual([0, 4]);
    expect(t.header[t.textColumns![1]]).toBe("County FIPS");
    const notes = t.notes.join(" ");
    expect(notes).toContain("HUD-USPS ZIP–County crosswalk (2026 Q2)");
    expect(notes).toContain("3 entries not found");
    expect(cellsToCsv(t.header, t.rows).split("\r\n")[3]).toContain("06037");
  });
  it("Connecticut note goes into the notes", () => {
    const ct = rec("06103", "09110", "Capitol Planning Region", "area", "CT");
    const t = countyExportTable(
      [
        {
          zip: "06103",
          record: ct,
          splits: splitsOf([], "Connecticut: planning regions"),
        },
      ],
      0,
      new Date(),
    );
    expect(t.notes).toContain("Connecticut: planning regions");
    expect(t.notes.join(" ")).toContain("Every ZIP code was found");
  });
});

describe("countyCard (build time, real data)", () => {
  it("Harris County: main ZIPs + ZIPs reaching in, partial marked, limited", () => {
    const c = countyCard("48201", "tx", "Texas", 60)!;
    expect(c.name).toBe("Harris County");
    expect(c.zips).toHaveLength(60);
    expect(c.total).toBeGreaterThan(200);
    const all = countyCard("48201", "tx", "Texas", 10_000)!;
    const z = new Map(all.zips.map((x) => [x.zip, x.partial]));
    expect(z.get("77002")).toBe(false);
    expect(z.get("77083")).toBe(true); // 61.7% Harris: main county, still partial
    expect(z.get("77546")).toBe(true); // main county Galveston, part in Harris
  });
  it("leading-zero FIPS (Los Angeles 06037) and unknown county", () => {
    expect(countyCard("06037", "ca", "California", 5)?.name).toBe(
      "Los Angeles County",
    );
    expect(countyCard("48999", "tx", "Texas", 5)).toBeNull();
  });
  it("HUD version for page text", () => {
    expect(hudVersionOf("tx")).toMatch(/^\d{4} Q[1-4]$/);
  });
});

describe("county scene", () => {
  const zips = [
    Z77083,
    rec("77001", HARRIS.fips, HARRIS.name, "po"),
    rec("77002", HARRIS.fips, HARRIS.name),
    rec("77469", FORT_BEND.fips, FORT_BEND.name),
    rec("77546", "48167", "Galveston County"),
  ];
  it("single: ZIPs of the ZIP's counties, colored by county, PO as squares", () => {
    const { scene, counties } = countySingleScene(
      Z77083,
      [HARRIS, FORT_BEND],
      zips,
      null,
    );
    expect(counties.map((c) => c.paint)).toEqual([
      categoryPaint(0),
      categoryPaint(1),
    ]);
    expect(scene.area.map((z) => [z.zip.zip, z.paint])).toEqual([
      ["77083", categoryPaint(0)],
      ["77002", categoryPaint(0)],
      ["77469", categoryPaint(1)],
    ]);
    expect(scene.po.map((z) => z.zip.zip)).toEqual(["77001"]);
    expect(scene.homeKey).toBe("s|77083|0");
  });
  it("bulk: points only, one color per county, no labels", () => {
    const { scene, counties } = countyBulkScene(
      [
        { record: Z77083, county: HARRIS },
        { record: zips[3], county: FORT_BEND },
        { record: zips[2], county: HARRIS },
      ],
      "k",
    );
    expect(counties).toHaveLength(2);
    expect(scene.pointsOnly).toBe(true);
    expect(scene.labels).toBe(false);
    expect(scene.area).toHaveLength(3);
    expect(countyBulkScene([], "").scene.homeKey).toBe("");
  });
  it("minSpanBox: one point gets a box", () => {
    const [w, s, e, n] = minSpanBox([-95, 29, -95, 29], 0.08);
    expect(e - w).toBeCloseTo(0.08);
    expect(n - s).toBeCloseTo(0.08);
    expect(minSpanBox([-96, 28, -94, 30], 0.08)).toEqual([-96, 28, -94, 30]);
    expect(minSpanBox([-96, 28, -94, 30], 0.08, 0.5)).toEqual([
      -97, 27, -93, 31,
    ]);
  });
});

describe("shapePrefixes", () => {
  const z = (zip: string, type: "area" | "po" = "area") =>
    rec(zip, HARRIS.fips, HARRIS.name, type);
  const sizes = { "770": 28, "773": 31, "774": 41, "775": 32, "772": 0.4 };
  it("only the chunks of the shown ZIPs (PO Box ZIPs need none)", () => {
    const zips = [z("77083"), z("77002"), z("77301"), z("77201", "po")];
    expect(shapePrefixes(zips, "77083", sizes, 300)).toEqual(["770", "773"]);
  });
  it("keeps the looked-up ZIP's chunk first, then the biggest groups, within the budget", () => {
    const zips = [z("77401"), z("77501"), z("77502"), z("77503"), z("77001")];
    expect(shapePrefixes(zips, "77401", sizes, 75)).toEqual(["774", "775"]);
    expect(shapePrefixes(zips, "77401", sizes, 10)).toEqual(["774"]);
  });
  it("prefixes missing from the index are skipped", () => {
    expect(shapePrefixes([z("99950")], "99950", sizes, 300)).toEqual([]);
  });
});
