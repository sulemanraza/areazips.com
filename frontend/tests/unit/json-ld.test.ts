import { describe, expect, it } from "vitest";
import {
  aboutJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  serializeJsonLd,
  siteJsonLd,
  webApplicationJsonLd,
} from "@/lib/json-ld";
import { SCHEMA_ONLY_PROFILES, SOCIAL_PROFILES } from "@/lib/site";

describe("serializeJsonLd", () => {
  it("escapes < so data cannot close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("schema builders", () => {
  it("makes WebSite + one Organization (stable id, profiles, founder by id)", () => {
    const nodes = siteJsonLd();
    expect(nodes.map((o) => o["@type"])).toEqual(["WebSite", "Organization"]);
    const org = nodes[1];
    expect(org).toMatchObject({
      "@id": "https://areazips.com/#organization",
      name: "AreaZips",
      alternateName: "AreaZips.com",
      url: "https://areazips.com/",
      logo: "https://areazips.com/icon-512.png",
      email: "hello@areazips.com",
      // The 6 footer profiles, then the listings (schema only).
      sameAs: [
        ...SOCIAL_PROFILES.map((p) => p.url),
        "https://www.g2.com/products/areazips/reviews",
        "https://www.crunchbase.com/organization/areazips",
      ],
      // A reference only: the full Person node lives on /about/.
      founder: { "@id": "https://areazips.com/about/#founder" },
    });
  });

  it("keeps the founder Person on /about/ under the id the Organization uses", () => {
    const [, person] = aboutJsonLd("/about/", "About");
    expect(person).toMatchObject({
      "@type": "Person",
      "@id": "https://areazips.com/about/#founder",
      name: "Suleman Raza",
      sameAs: ["https://www.linkedin.com/in/sulemanraza/"],
    });
  });

  it("keeps the schema-only listings out of the footer profiles", () => {
    const footer = SOCIAL_PROFILES.map((p) => p.url) as readonly string[];
    expect(SCHEMA_ONLY_PROFILES.some((u) => footer.includes(u))).toBe(false);
  });

  it("lists 6 official profiles, each once, over https", () => {
    const urls = SOCIAL_PROFILES.map((p) => p.url);
    expect(urls).toHaveLength(6);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((u) => u.startsWith("https://"))).toBe(true);
  });

  it("leaves crumbs without a path out (except the last) and renumbers", () => {
    const list = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "ZIP codes", path: "/zip-codes/" },
      { name: "Georgia" },
      { name: "Atlanta", path: "/zip-codes/ga/atlanta/" },
    ]);
    const items = list.itemListElement as Record<string, unknown>[];
    expect(items.map((i) => i.name)).toEqual(["Home", "ZIP codes", "Atlanta"]);
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(items[2].item).toBe("https://areazips.com/zip-codes/ga/atlanta/");
    expect(items.every((i) => typeof i.item === "string")).toBe(true);
  });

  it("keeps a last crumb without a path (no item URL)", () => {
    const list = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "X" }]);
    const items = list.itemListElement as Record<string, unknown>[];
    expect(items).toHaveLength(2);
    expect(items[1]).not.toHaveProperty("item");
  });

  it("makes FAQPage questions with answers", () => {
    const faq = faqJsonLd([{ question: "Q?", answer: "A." }]);
    expect(faq.mainEntity).toEqual([
      {
        "@type": "Question",
        name: "Q?",
        acceptedAnswer: { "@type": "Answer", text: "A." },
      },
    ]);
  });

  it("marks tools as free web applications", () => {
    const app = webApplicationJsonLd("Tool", "/zip-code-map/", {
      description: "D",
      featureList: ["A", "B"],
    });
    expect(app.url).toBe("https://areazips.com/zip-code-map/");
    expect(app.description).toBe("D");
    expect(app.featureList).toEqual(["A", "B"]);
    expect(app.provider).toEqual({
      "@id": "https://areazips.com/#organization",
    });
    expect(app.offers).toEqual({
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    });
  });
});
