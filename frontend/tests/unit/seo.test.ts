import { describe, expect, it } from "vitest";
import { loadCityPage, loadStatePage } from "@/lib/data/build-locations";
import {
  LAUNCH_CITIES,
  cityPath,
  getLaunchStates,
  statePath,
} from "@/lib/us/locations";
import {
  PAGE_META,
  absoluteUrl,
  cityMeta,
  fitDescription,
  fitTitle,
  pageMetadata,
  stateMeta,
} from "@/lib/seo";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, TITLE_MAX } from "@/lib/site";

// Real launch pages (build-time data), so the limits hold for every number.
const stateMetas = getLaunchStates().map((s) =>
  stateMeta(s, statePath(s.code), loadStatePage(s.code)!.summary),
);
const cityMetas = LAUNCH_CITIES.map((c) =>
  cityMeta(c, cityPath(c), loadCityPage(c.state, c.slug)!.summary),
);
const allMeta = [...Object.values(PAGE_META), ...stateMetas, ...cityMetas];

describe("page metadata", () => {
  it("builds absolute canonical URLs with trailing slash", () => {
    expect(absoluteUrl("/")).toBe("https://areazips.com/");
    expect(absoluteUrl("/zip-codes/tx/")).toBe(
      "https://areazips.com/zip-codes/tx/",
    );
  });

  it("sets canonical, Open Graph URL and absolute title", () => {
    const meta = pageMetadata(PAGE_META.about);
    expect(meta.alternates?.canonical).toBe("https://areazips.com/about/");
    expect(meta.openGraph?.url).toBe("https://areazips.com/about/");
    expect(meta.title).toEqual({ absolute: PAGE_META.about.title });
  });

  it("location titles: map keyword + ZIP count; NYC uses its short name", () => {
    const houston =
      cityMetas[LAUNCH_CITIES.findIndex((c) => c.slug === "houston")];
    expect(houston.title).toMatch(
      /^Houston ZIP Code Map & List – (All )?178 ZIP/,
    );
    const nyc =
      cityMetas[LAUNCH_CITIES.findIndex((c) => c.slug === "new-york")];
    expect(nyc.title).toMatch(/^NYC ZIP Code Map & List – /);
    expect(stateMetas[0].title).toMatch(/^California ZIP Code Map & List – /);
    expect(stateMetas[0].description).toMatch(
      /^California has 2,593 ZIP codes in 58 counties\./,
    );
  });

  it("noindex pages say so", () => {
    const m = { ...cityMetas[0], noindex: true };
    expect(pageMetadata(m).robots).toEqual({ index: false, follow: true });
    expect(pageMetadata(PAGE_META.about).robots).toBeUndefined();
  });

  it("fitTitle / fitDescription pick the first option inside the limits", () => {
    expect(fitTitle(["x".repeat(61), "y".repeat(60)])).toBe("y".repeat(60));
    expect(fitTitle(["x".repeat(70), "y".repeat(65)])).toBe("y".repeat(65));
    expect(fitDescription(["a".repeat(120), "b".repeat(150)])).toBe(
      "b".repeat(150),
    );
    expect(fitDescription(["a".repeat(120), "b".repeat(170)])).toBe(
      "a".repeat(120),
    );
  });

  it("gives every page a unique title and description", () => {
    const titles = allMeta.map((m) => m.title);
    const descriptions = allMeta.map((m) => m.description);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("keeps descriptions within 140–160 and titles within 60 characters", () => {
    for (const m of allMeta) {
      expect(m.description.length, m.path).toBeGreaterThanOrEqual(
        DESCRIPTION_MIN,
      );
      expect(m.description.length, m.path).toBeLessThanOrEqual(DESCRIPTION_MAX);
      expect(m.title.length, m.path).toBeLessThanOrEqual(TITLE_MAX);
    }
  });

  it("uses lowercase paths that end with a slash", () => {
    for (const m of allMeta) expect(m.path).toMatch(/^\/([a-z0-9-]+\/)*$/);
  });
});
