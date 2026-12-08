import { describe, expect, it } from "vitest";
import type { CountySplit, StateCountySplits } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import { moreCityPages, namesakeCity } from "@/lib/us/city-links";
import {
  cityNotes,
  poShareNote,
  populationRangeNote,
  prefixNote,
  sharedZipsNote,
  splitZipsNote,
  stateLabel,
  type CityNoteInput,
} from "@/lib/us/city-notes";

const rec = (zip: string, p: Partial<ZipRecord> = {}): ZipRecord => ({
  zip,
  type: "area",
  state: "TX",
  city: "Houston",
  countyFips: "48201",
  county: "Harris County",
  lat: 29.76,
  lng: -95.36,
  landSqMi: 1,
  pop: 1000,
  ...p,
});

const splitsOf = (zips: Record<string, CountySplit>): StateCountySplits => ({
  hudVersion: "2026 Q2",
  note: null,
  zips: new Map(Object.entries(zips)),
});

const share = (name: string, s: number) => ({ fips: "", name, share: s });

function input(p: Partial<CityNoteInput> = {}): CityNoteInput {
  return {
    name: "Houston",
    stateName: "Texas",
    members: [],
    stateZips: [],
    splits: splitsOf({}),
    acsLabel: "ACS 5-year 2020–2024",
    ...p,
  };
}

describe("city notes: PO Box share vs state", () => {
  const state = [
    ...Array.from({ length: 8 }, (_, i) => rec(`7${i}000`)),
    rec("79001", { type: "po" }),
    rec("79002", { type: "po" }),
  ]; // 20 % PO
  it("says so when the city is 10+ points away", () => {
    const members = [rec("77001", { type: "po" }), rec("77002")]; // 50 %
    expect(poShareNote(input({ members, stateZips: state }))).toBe(
      "PO Box and unique ZIPs are 50% of Houston’s ZIP codes (1 of 2) – higher than across Texas (20%).",
    );
  });
  it("stays quiet when the shares are close", () => {
    const members = [
      rec("77001", { type: "po" }),
      ...Array.from({ length: 4 }, (_, i) => rec(`7710${i}`)),
    ]; // 20 %
    expect(poShareNote(input({ members, stateZips: state }))).toBeNull();
  });
});

describe("city notes: state name in comparisons", () => {
  it("New York City compares with New York State", () => {
    expect(stateLabel("New York", "New York City")).toBe("New York State");
    expect(stateLabel("Texas", "Houston")).toBe("Texas");
  });
  it("the PO Box sentence uses it", () => {
    const state = [
      ...Array.from({ length: 8 }, (_, i) => rec(`1${i}000`)),
      rec("19001", { type: "po" }),
      rec("19002", { type: "po" }),
    ];
    const members = [rec("10001", { type: "po" }), rec("10002")];
    expect(
      poShareNote(
        input({
          name: "New York City",
          stateName: "New York",
          members,
          stateZips: state,
        }),
      ),
    ).toMatch(/higher than across New York State \(20%\)\.$/);
  });
});

describe("city notes: ZIP prefixes", () => {
  it("one prefix", () => {
    const members = [rec("98101"), rec("98199")];
    expect(prefixNote(input({ name: "Seattle", members }))).toBe(
      "Every Seattle ZIP code starts with 981.",
    );
  });
  it("a few prefixes, with counts", () => {
    const members = [rec("78701"), rec("78702"), rec("73301")];
    expect(prefixNote(input({ name: "Austin", members }))).toBe(
      "Austin ZIP codes start with 733 (1 ZIP) and 787 (2 ZIPs).",
    );
  });
  it("too many prefixes → no sentence", () => {
    const members = ["100", "104", "110", "112", "113"].map((p) =>
      rec(`${p}01`),
    );
    expect(prefixNote(input({ members }))).toBeNull();
  });
});

describe("city notes: split ZIPs", () => {
  it("names up to 3, largest second share first, then 'and N more'", () => {
    const two = (b: number): CountySplit => ({
      hud: [share("Harris County", 1 - b), share("Fort Bend County", b)],
      land: [],
    });
    const members = ["77001", "77002", "77003", "77004", "77005"].map((z) =>
      rec(z),
    );
    const splits = splitsOf({
      "77001": two(0.1),
      "77002": two(0.4),
      "77003": two(0.2),
      "77004": two(0.3),
    });
    expect(splitZipsNote(input({ members, splits }))).toBe(
      "4 Houston ZIP codes cross a county line: 77002 (Harris County / Fort Bend County), 77004 (Harris County / Fort Bend County), 77003 (Harris County / Fort Bend County) and 1 more.",
    );
  });
  it("New York City: a borough line, with borough names", () => {
    const hud = [
      { fips: "36061", name: "New York County", share: 0.7 },
      { fips: "36047", name: "Kings County", share: 0.3 },
    ];
    expect(
      splitZipsNote(
        input({
          name: "New York City",
          members: [rec("10038")],
          splits: splitsOf({ "10038": { hud, land: [] } }),
          boroughs: [
            { fips: "36061", label: "Manhattan (New York County)" },
            { fips: "36047", label: "Brooklyn (Kings County)" },
          ],
        }),
      ),
    ).toBe(
      "1 New York City ZIP code crosses a borough line: 10038 (Manhattan / Brooklyn).",
    );
  });
  it("none split → no sentence", () => {
    expect(splitZipsNote(input({ members: [rec("77001")] }))).toBeNull();
  });
});

describe("city notes: population range", () => {
  it("fewest vs most people, skipping PO Box, empty and no-land ZIPs", () => {
    const members = [
      rec("77001", { pop: 50 }),
      rec("77002", { pop: 90_000 }),
      rec("77003", { pop: 200 }),
      rec("77004", { pop: 300 }),
      rec("77005", { pop: 400 }),
      rec("77006", { pop: 0 }),
      rec("77007", { pop: 10, landSqMi: 0 }),
      rec("77008", { pop: 5, type: "po" }),
    ];
    expect(populationRangeNote(input({ members }))).toBe(
      "People per area ZIP range from about 50 in 77001 to 90,000 in 77002 (ACS 5-year 2020–2024 estimates).",
    );
  });
  it("fewer than 5 ZIPs with people → no sentence", () => {
    const members = ["77001", "77002", "77003", "77004"].map((z) => rec(z));
    expect(populationRangeNote(input({ members }))).toBeNull();
  });
});

describe("city notes: shared ZIPs and the whole list", () => {
  it("names the ZIPs shared with another city page", () => {
    expect(
      sharedZipsNote(
        "Dallas",
        ["75201", "75202"],
        [
          { name: "Irving, TX", zips: ["75202", "75038"] },
          { name: "Austin, TX", zips: ["78701"] },
        ],
      ),
    ).toBe("Dallas shares ZIP codes with Irving, TX (75202).");
    expect(sharedZipsNote("Dallas", ["75201"], [])).toBeNull();
  });
  it("cityNotes keeps the fixed order and drops empty rules", () => {
    const members = [rec("98101"), rec("98102")];
    expect(cityNotes(input({ name: "Seattle", members }))).toEqual([
      "Every Seattle ZIP code starts with 981.",
    ]);
  });
});

describe("city links", () => {
  const link = (name: string, state: string, lat: number, lng: number) => ({
    name,
    state,
    href: `/${name}/`,
    zips: 10,
    center: { lat, lng },
  });
  it("same state first, then the rest, each nearest first; never itself", () => {
    const self = {
      href: "/Houston/",
      state: "tx",
      center: { lat: 29.76, lng: -95.37 },
    };
    const all = [
      link("Houston", "tx", 29.76, -95.37),
      link("Miami", "fl", 25.77, -80.19),
      link("Dallas", "tx", 32.78, -96.8),
      link("Austin", "tx", 30.27, -97.74),
      link("Atlanta", "ga", 33.75, -84.39),
    ];
    const out = moreCityPages(self, all, 4).map((c) => c.name);
    expect(out).toEqual(["Austin", "Dallas", "Atlanta", "Miami"]);
  });
  it("namesake city: New York → New York City; Texas → none", () => {
    expect(namesakeCity("ny", "New York")?.slug).toBe("new-york");
    expect(namesakeCity("tx", "Texas")).toBeUndefined();
  });
});
