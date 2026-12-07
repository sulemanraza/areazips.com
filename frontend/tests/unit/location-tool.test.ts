import { describe, expect, it } from "vitest";
import { hubSearchTarget } from "@/components/hub/HubSearch";
import type { StateInfo } from "@/lib/data/loaders";
import {
  locationCells,
  locationFileBase,
  locationHeader,
} from "@/lib/exports/location-export";
import { contextZips, locationScene } from "@/lib/map/location-scene";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  describeFilter,
  filterRows,
  NO_FILTER,
  rowTotals,
  sortRows,
  toLocRows,
  withSplits,
} from "@/lib/search/location-list";
import { decodeLocHash, encodeLocHash } from "@/lib/search/location-url";
import { hubFaq } from "@/lib/us/hub-faq";
import { stateTileCells } from "@/lib/us/state-tiles";

const rec = (zip: string, p: Partial<ZipRecord> = {}): ZipRecord => ({
  zip,
  type: "area",
  state: "TX",
  city: "Houston",
  countyFips: "48201",
  county: "Harris County",
  lat: 29.76,
  lng: -95.36,
  landSqMi: 2,
  pop: 100,
  ...p,
});

const records = [
  rec("77002", { pop: 20000, landSqMi: 2 }),
  rec("77083", { countyFips: "48157", county: "Fort Bend County", pop: 9 }),
  rec("77201", { type: "po", pop: null, landSqMi: null, lat: 30 }),
  rec("77494", { city: "Katy", pop: null, lng: -95.8 }),
];
const splits = new Map([
  [
    "77083",
    {
      hud: [
        { fips: "48157", name: "Fort Bend County", share: 0.6 },
        { fips: "48201", name: "Harris County", share: 0.4 },
      ],
      land: [],
    },
  ],
]);
const rows = toLocRows(records, { lat: 29.76, lng: -95.36 }, splits);

describe("location list", () => {
  it("rows carry miles, HUD split only for split ZIPs, no area figures for PO Boxes", () => {
    expect(rows[0]).toMatchObject({ zip: "77002", miles: 0, share: null });
    expect(rows[1]).toMatchObject({
      share: 0.6,
      others: "Harris County (40.0%)",
    });
    expect(rows[2]).toMatchObject({ type: "po", pop: null, landSqMi: null });
    expect(rows[2].miles).toBeGreaterThan(15);
  });

  it("filters by ZIP prefix, name, type and county", () => {
    const zips = (f: Partial<typeof NO_FILTER>) =>
      filterRows(rows, { ...NO_FILTER, ...f }).map((r) => r.zip);
    expect(zips({ q: "772" })).toEqual(["77201"]);
    expect(zips({ q: "katy" })).toEqual(["77494"]);
    expect(zips({ q: "fort bend" })).toEqual(["77083"]);
    expect(zips({ type: "po" })).toEqual(["77201"]);
    expect(zips({ county: "48157" })).toEqual(["77083"]);
    expect(zips({})).toHaveLength(4);
  });

  it("sorts numbers both ways with missing values last", () => {
    expect(sortRows(rows, "pop", -1).map((r) => r.zip)).toEqual([
      "77002",
      "77083",
      "77201",
      "77494",
    ]);
    expect(sortRows(rows, "pop", 1).map((r) => r.zip)).toEqual([
      "77083",
      "77002",
      "77201",
      "77494",
    ]);
    expect(sortRows(rows, "county", 1)[0].zip).toBe("77083");
  });

  it("sorts by ZIP both ways", () => {
    expect(sortRows(rows, "zip", -1).map((r) => r.zip)).toEqual([
      "77494",
      "77201",
      "77083",
      "77002",
    ]);
  });

  it("splits arriving later change only the split rows (same objects otherwise)", () => {
    const base = toLocRows(records, null, null);
    const next = withSplits(base, splits);
    expect(next[0]).toBe(base[0]);
    expect(next[1]).not.toBe(base[1]);
    expect(next[1].share).toBe(0.6);
  });

  it("totals count area / PO, counties, people and land of the area ZIPs", () => {
    expect(rowTotals(rows)).toEqual({
      zips: 4,
      area: 3,
      po: 1,
      counties: 2,
      population: 20009,
      landSqMi: 6,
    });
  });

  it("describes the filters in words", () => {
    expect(
      describeFilter({ q: " katy ", type: "area", county: "1" }, "Harris"),
    ).toBe("search “katy”, area ZIPs only, Harris");
    expect(describeFilter(NO_FILTER, null)).toBe("");
  });
});

describe("location link hash", () => {
  it("round-trips filters and the ZIP; ignores bad values", () => {
    const link = {
      filter: { q: "katy tx", type: "po" as const, county: "48201" },
      zip: "77494",
    };
    const hash = encodeLocHash(link);
    expect(hash).toBe("#q=katy%20tx&t=po&c=48201&zip=77494");
    expect(decodeLocHash(hash)).toEqual(link);
    expect(decodeLocHash("#zip=7749&t=x&c=abc&q=%E0")).toEqual({
      filter: NO_FILTER,
      zip: null,
    });
    expect(encodeLocHash({ filter: NO_FILTER, zip: null })).toBe("");
  });
});

describe("location exports", () => {
  it("keeps the ZIP as text, every column, miles only with a center", () => {
    const head = locationHeader("Houston");
    const cells = locationCells(rows[1], "TX", true);
    expect(cells).toHaveLength(head.length);
    expect(cells[0]).toBe("77083");
    expect(cells[6]).toBe(60);
    expect(head.at(-1)).toBe("Miles from Houston (straight line)");
    expect(locationHeader(null)).toHaveLength(head.length - 1);
    expect(locationFileBase("tx", "houston")).toBe(
      "areazips-tx-houston-zip-codes",
    );
  });
});

describe("location map scene", () => {
  it("colors the page's ZIPs by county, PO squares, pin, fixed home key", () => {
    const { scene, counties } = locationScene({
      members: records,
      context: [],
      shapes: null,
      neighbors: null,
      pin: { lat: 29.76, lng: -95.36, label: "Houston" },
    });
    expect(scene.area).toHaveLength(3);
    expect(scene.po.map((z) => z.zip.zip)).toEqual(["77201"]);
    expect(scene.pins[0].label).toBe("Houston");
    expect(counties[0]).toMatchObject({ name: "Harris County", zips: 3 });
    expect(scene.homeKey).toBe("loc|0");
    expect(scene.homePadding).toBeLessThan(0.05);
  });

  it("context = other area ZIPs near the city only", () => {
    const state = [
      ...records,
      rec("77099", { lat: 29.8 }),
      rec("79901", { lat: 31.7, lng: -106.4 }),
      rec("77299", { type: "po", lat: 29.8 }),
    ];
    const ctx = contextZips(state, records.slice(0, 2), 0.5);
    expect(ctx.map((z) => z.zip)).toEqual([]);
    const wide = contextZips(state, records, 0.5);
    expect(wide.map((z) => z.zip)).toEqual(["77099"]);
  });
});

describe("hub", () => {
  const states = [
    { code: "tx", name: "Texas", zips: 2600, area: 1990, po: 610 },
    { code: "ak", name: "Alaska", zips: 270, area: 238, po: 32 },
  ] as StateInfo[];

  it("FAQ answers come from the counts", () => {
    const faq = hubFaq(states, ["tx"]);
    expect(faq).toHaveLength(4);
    expect(faq[0].answer).toContain("2,870 ZIP codes");
    expect(faq[1].answer).toContain("Texas (2,600)");
    expect(faq[3].answer).toContain("2,228 area ZIP codes");
  });

  it("search goes to the ZIP code map; bad ZIPs give an error", () => {
    expect(hubSearchTarget("77002")).toEqual({
      url: "/zip-code-map/#zip=77002",
    });
    expect(hubSearchTarget("Pasadena")).toEqual({
      url: "/zip-code-map/#q=Pasadena",
    });
    expect(hubSearchTarget("Houston, TX")).toEqual({
      url: "/zip-code-map/#q=Houston%2C%20TX",
    });
    expect("error" in hubSearchTarget("")).toBe(true);
    expect("error" in hubSearchTarget("7700")).toBe(true);
    expect("error" in hubSearchTarget("!!")).toBe(true);
  });

  it("tile map has 50 states + DC once each", () => {
    const cells = stateTileCells().filter(Boolean);
    expect(cells).toHaveLength(51);
    expect(new Set(cells).size).toBe(51);
  });
});
