import { describe, expect, it } from "vitest";
import { loadCityPage, loadStatePage } from "@/lib/data/build-locations";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  countyGroups,
  downtownZip,
  nearbyPlaces,
  needsNoindex,
  type AreaFacts,
} from "@/lib/us/location-facts";
import { placeHref, STATIC_ROWS } from "@/lib/us/location-page";
import { LAUNCH_CITIES, LAUNCH_STATE_CODES } from "@/lib/us/locations";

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
  pop: 100,
  ...p,
});

describe("location facts (pure)", () => {
  it("downtown ZIP = nearest area ZIP with people, never a PO Box or empty ZIP", () => {
    const center = { lat: 29.76, lng: -95.36 };
    const members = [
      rec("77001", { type: "po" }),
      rec("77002", { pop: 0, lat: 29.7601 }),
      rec("77010", { landSqMi: 0, lat: 29.7602 }),
      rec("77003", { lat: 29.77 }),
      rec("77004", { lat: 29.9 }),
    ];
    expect(downtownZip(members, center)?.zip).toBe("77003");
    expect(downtownZip(members, center, false)?.zip).toBe("77002");
    expect(downtownZip(members.slice(2), center, false)?.zip).toBe("77010");
    expect(downtownZip([rec("77001", { type: "po" })], center)).toBeNull();
  });

  it("groups ZIPs by county, borough labels keep their order", () => {
    const m = [
      rec("1", { countyFips: "a", county: "A County" }),
      rec("2", { countyFips: "b", county: "B County", pop: 5 }),
      rec("3", { countyFips: "b", county: "B County", type: "po", pop: null }),
    ];
    const g = countyGroups(m);
    expect(g.map((x) => [x.label, x.zips.length, x.population])).toEqual([
      ["B County", 2, 5],
      ["A County", 1, 100],
    ]);
    const named = countyGroups(m, [
      { fips: "a", label: "Alpha" },
      { fips: "b", label: "Beta" },
    ]);
    expect(named.map((x) => x.label)).toEqual(["Alpha", "Beta"]);
  });

  it("nearby places leave out the city's own ZIPs and its name, nearest first", () => {
    const all = [
      rec("1"),
      rec("2", { city: "Bellaire", lat: 29.7 }),
      rec("3", { city: "Katy", lat: 29.79, lng: -95.82 }),
      rec("4", { city: "Pasadena", lat: 29.69, lng: -95.2 }),
    ];
    const near = nearbyPlaces(all, new Set(["1"]), "Houston", rec("0"), 2);
    expect(near.map((p) => p.name)).toEqual(["Bellaire", "Pasadena"]);
  });

  it("noindex below 5 ZIPs or with missing facts", () => {
    const base = {
      zips: 10,
      zip_range: ["1", "2"],
      largest_land: { zip: "1", value: 1, place: "x" },
      most_people: { zip: "1", value: 1, place: "x" },
      zcta_population_sum: 5,
    } as unknown as AreaFacts;
    expect(needsNoindex(base)).toBe(false);
    expect(needsNoindex({ ...base, zips: 4 })).toBe(true);
    expect(needsNoindex({ ...base, most_people: null })).toBe(true);
    expect(needsNoindex({ ...base, noindex: true })).toBe(true);
  });

  it("place links go to a city page when one exists, else the map search", () => {
    expect(placeHref("Houston", "tx")).toBe("/zip-codes/tx/houston/");
    expect(placeHref("New York", "ny")).toBe("/zip-codes/ny/new-york/");
    expect(placeHref("Pasadena", "tx")).toBe(
      "/zip-code-map/#q=Pasadena%2C%20TX",
    );
  });
});

describe("location pages from the real data", () => {
  it("every launch state and city has a page with the file's numbers", () => {
    for (const st of LAUNCH_STATE_CODES) {
      const p = loadStatePage(st)!;
      expect(p).not.toBeNull();
      expect(p.totals.zips).toBe(p.summary.zips);
      expect(p.totals.area + p.totals.po).toBe(p.summary.zips);
      expect(p.firstRows).toHaveLength(Math.min(STATIC_ROWS, p.summary.zips));
    }
    for (const c of LAUNCH_CITIES) {
      const p = loadCityPage(c.state, c.slug)!;
      expect(p.summary.zips).toBe(p.members!.length);
      expect(p.totals.zips).toBe(p.summary.zips);
      expect(p.noindex).toBe(false);
    }
  });

  it("Houston: 178 ZIPs, downtown 77002, Harris + Fort Bend", () => {
    const p = loadCityPage("tx", "houston")!;
    expect(p.summary.zips).toBe(178);
    expect(p.summary.downtown?.zip).toBe("77002");
    expect(p.summary.groups.map((g) => g.label)).toEqual([
      "Harris County",
      "Fort Bend County",
    ]);
    expect(p.firstRows[0].zip).toBe("77001");
    expect(p.firstRows[1].miles).toBeGreaterThan(0);
  });

  it("downtown ZIP skips ZIPs without residents (Atlanta 30334, Seattle 98164)", () => {
    const atl = loadCityPage("ga", "atlanta")!.summary;
    expect(atl.nearestToCenter?.zip).toBe("30334");
    expect(atl.downtown?.zip).not.toBe("30334");
    const sea = loadCityPage("wa", "seattle")!.summary;
    expect(sea.downtown?.zip).not.toBe("98164");
  });

  it("New York City uses the five boroughs; Chicago measures from State & Madison", () => {
    const nyc = loadCityPage("ny", "new-york")!;
    expect(nyc.summary.zips).toBe(311);
    expect(nyc.countyOptions.map((o) => o.label)[0]).toBe(
      "Manhattan (New York County)",
    );
    expect(nyc.countyOptions).toHaveLength(5);
    const chi = loadCityPage("il", "chicago")!;
    expect(chi.center).toMatchObject({ lat: 41.8819, lng: -87.6278 });
    expect(chi.summary.downtown?.zip).toBe("60602");
  });

  it("FAQ answers differ between pages (no copied sentences)", () => {
    const answers = new Map<string, string>();
    for (const c of LAUNCH_CITIES) {
      for (const f of loadCityPage(c.state, c.slug)!.faq) {
        const seen = answers.get(f.answer);
        expect(seen, `${c.slug}: ${f.answer}`).toBeUndefined();
        answers.set(f.answer, c.slug);
      }
    }
    for (const st of LAUNCH_STATE_CODES)
      for (const f of loadStatePage(st)!.faq) {
        expect(answers.has(f.answer)).toBe(false);
        answers.set(f.answer, st);
      }
  });

  it("state pages measure from the biggest city and list the places", () => {
    const tx = loadStatePage("tx")!;
    expect(tx.center?.label).toBe("Houston");
    expect(tx.places[0]).toMatchObject({
      name: "Houston",
      href: "/zip-codes/tx/houston/",
    });
    expect(tx.cityPages.map((c) => c.name)).toContain("Austin, TX");
    expect(loadStatePage("nj")!.center?.label).toBe("Newark");
    // Same counts as the pipeline's city list (only tie order may differ).
    const file = new Map(tx.summary.topPlaces.map((p) => [p.name, p.zips]));
    expect(file.get("Houston")).toBe(178);
    expect(tx.places).toHaveLength(1469);
    expect(tx.places.reduce((n, p) => n + p.zips, 0)).toBe(2600);
  });
});

describe("pages with missing facts (noindex) still build", () => {
  it("leaves out the sentences and FAQ items it has no data for", async () => {
    const { cityPage } = await import("@/lib/us/location-page");
    const { stateSplits, stateZips } =
      await import("@/lib/data/build-examples");
    const { buildDataFile, readJsonFile } =
      await import("@/lib/data/country-files");
    const file = readJsonFile<import("@/lib/us/location-facts").CityPageFile>(
      buildDataFile("pages", "tx-houston.json"),
    );
    const page = cityPage(
      { ...file, largest_land: null, most_people: null, zip_range: null },
      {
        stateZips: stateZips("tx"),
        splits: stateSplits("tx"),
        acsLabel: "ACS 5-year 2020–2024",
      },
    );
    expect(page.noindex).toBe(true);
    const qs = page.faq.map((f) => f.question).join(" | ");
    expect(qs).not.toMatch(/largest|most people/);
    expect(page.faq.length).toBeGreaterThan(2);
  });
});
