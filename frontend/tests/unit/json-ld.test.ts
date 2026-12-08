import { describe, expect, it } from "vitest";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  serializeJsonLd,
  siteJsonLd,
  webApplicationJsonLd,
} from "@/lib/json-ld";
import { boldParts, stripBold } from "@/lib/ui/bold-marks";

describe("bold marks", () => {
  it("splits and strips **bold** marks", () => {
    expect(boldParts("Color by **population** or county")).toEqual([
      { text: "Color by ", bold: false },
      { text: "population", bold: true },
      { text: " or county", bold: false },
    ]);
    expect(stripBold("**Bulk**: up to 1,000")).toBe("Bulk: up to 1,000");
  });
});

describe("serializeJsonLd", () => {
  it("escapes < so data cannot close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("schema builders", () => {
  it("makes WebSite + Organization", () => {
    const [site, org] = siteJsonLd();
    expect(site["@type"]).toBe("WebSite");
    expect(org["@type"]).toBe("Organization");
    expect(org.logo).toBe("https://areazips.com/icon-512.png");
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
