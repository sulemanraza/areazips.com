import { describe, expect, it } from "vitest";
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
  pageMetadata,
  stateMeta,
} from "@/lib/seo";

const allMeta = [
  ...Object.values(PAGE_META),
  ...getLaunchStates().map((s) => stateMeta(s, statePath(s.code))),
  ...LAUNCH_CITIES.map((c, i) => cityMeta(c, cityPath(c), 100 + i)),
];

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

  it("city titles carry the ZIP count; noindex pages say so", () => {
    const m = cityMeta(LAUNCH_CITIES[0], "/x/", 1234, true);
    expect(m.title).toContain("(1,234 ZIPs)");
    expect(m.description).toMatch(/^All 1,234 /);
    expect(pageMetadata(m).robots).toEqual({ index: false, follow: true });
    expect(pageMetadata(PAGE_META.about).robots).toBeUndefined();
  });

  it("gives every page a unique title and description", () => {
    const titles = allMeta.map((m) => m.title);
    const descriptions = allMeta.map((m) => m.description);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("keeps descriptions within 100–165 characters", () => {
    for (const m of allMeta) {
      expect(m.description.length, m.path).toBeGreaterThanOrEqual(100);
      expect(m.description.length, m.path).toBeLessThanOrEqual(165);
    }
  });

  it("uses lowercase paths that end with a slash", () => {
    for (const m of allMeta) expect(m.path).toMatch(/^\/([a-z0-9-]+\/)*$/);
  });
});
