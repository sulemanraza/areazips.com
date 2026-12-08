import { describe, expect, it } from "vitest";
import { sourcesFile } from "@/lib/data/build-data";
import { aboutJsonLd, contactJsonLd, siteJsonLd } from "@/lib/json-ld";
import { llmsText, placeAnswer } from "@/lib/llms";
import { ogImages } from "@/lib/og/og-pages";
import { PAGE_META, ogImagePath, pageMetadata } from "@/lib/seo";
import {
  CONTACT_EMAIL,
  FOUNDER,
  LEGAL_UPDATED,
  TEXT_PAGE_UPDATED,
} from "@/lib/site";
import {
  indexablePaths,
  lastModifiedOf,
  launchLocationPages,
} from "@/lib/site-pages";

describe("sitemap paths", () => {
  const paths = indexablePaths();
  it("has the 30 launch URLs, each once, with trailing slash", () => {
    expect(paths).toHaveLength(30);
    expect(new Set(paths).size).toBe(30);
    expect(paths.every((p) => p.startsWith("/") && p.endsWith("/"))).toBe(true);
  });
  it("lastmod: text pages their own date, data pages the data day", () => {
    expect(lastModifiedOf("/zip-codes/tx/", "2026-12-06")).toBe("2026-12-06");
    expect(lastModifiedOf("/privacy/", "2026-12-06")).toBe(LEGAL_UPDATED);
    expect(lastModifiedOf("/about/", "2027-03-01")).toBe(
      TEXT_PAGE_UPDATED["/about/"],
    );
    // Data sources shows data too: the later of its text date and the data day.
    expect(lastModifiedOf("/data-sources/", "2027-03-01")).toBe("2027-03-01");
    expect(lastModifiedOf("/data-sources/", "2026-01-01")).toBe(
      TEXT_PAGE_UPDATED["/data-sources/"],
    );
  });
});

describe("Open Graph images", () => {
  const images = ogImages();
  it("default, 3 tools, 5 states and 15 cities", () => {
    expect(images.size).toBe(24);
    expect(images.get("tx-houston")?.title).toBe("Houston, TX ZIP codes");
  });
  it("pages point at their image, others at the default", () => {
    expect(ogImagePath()).toBe("/og-image.png");
    expect(ogImagePath("tx")).toBe("/og/tx.png");
    const og = pageMetadata(PAGE_META.zipMap).openGraph?.images;
    expect(JSON.stringify(og)).toContain("/og/zip-code-map.png");
    for (const meta of Object.values(PAGE_META))
      if ("og" in meta) expect(images.has(meta.og)).toBe(true);
  });
});

describe("llms.txt", () => {
  const places = launchLocationPages();
  it("answers with the page's own numbers", () => {
    const tx = places.find((p) => p.path === "/zip-codes/tx/")!;
    expect(placeAnswer(tx.summary)).toMatch(
      /^Texas has [\d,]+ ZIP codes \([\d,]+ area, [\d,]+ PO Box or unique\), \d{5}–\d{5}, in \d+ counties\.$/,
    );
    const nyc = places.find((p) => p.path === "/zip-codes/ny/new-york/")!;
    expect(placeAnswer(nyc.summary)).toMatch(/in 5 boroughs\.$/);
  });
  it("lists the tools, every place and the data sources", () => {
    const text = llmsText({
      totalZips: 40977,
      updated: "December 2026",
      places,
    });
    expect(text.startsWith("# AreaZips\n")).toBe(true);
    expect(text).toContain("40,977 US ZIP codes");
    expect(text).toContain("https://areazips.com/data-sources/");
    expect(text).toContain("rebuilt at most once a quarter");
    expect(text).toContain("square miles");
    for (const p of places)
      expect(text).toContain(`https://areazips.com${p.path}`);
  });
});

describe("schema", () => {
  it("Organization carries the email and an @id", () => {
    const org = siteJsonLd().find((o) => o["@type"] === "Organization")!;
    expect(org.email).toBe(CONTACT_EMAIL);
    expect(org["@id"]).toBe("https://areazips.com/#organization");
    expect(org.founder).toEqual({
      "@id": "https://areazips.com/about/#founder",
    });
  });
  it("About: AboutPage + Person; Contact: ContactPage", () => {
    const [about, person] = aboutJsonLd("/about/", "About AreaZips");
    expect(about.name).toBe("About AreaZips");
    expect(about["@type"]).toBe("AboutPage");
    expect(person).toMatchObject({
      "@type": "Person",
      name: FOUNDER.name,
      url: FOUNDER.url,
    });
    expect(contactJsonLd("/contact/", "Contact us")).toMatchObject({
      "@type": "ContactPage",
      name: "Contact us",
    });
  });
});

describe("data sources page data", () => {
  it("has every rule the page shows", () => {
    const { rules, state_notes } = sourcesFile();
    expect(rules.city_exceptions["new-york"]).toBeDefined();
    expect(rules.city_center_overrides.chicago.lat).toBeCloseTo(41.8819);
    expect(state_notes.ct).toMatch(/planning regions/);
  });
});
