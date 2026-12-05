import { describe, expect, it } from "vitest";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  serializeJsonLd,
  siteJsonLd,
  webApplicationJsonLd,
} from "@/lib/json-ld";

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

  it("numbers breadcrumbs and leaves out URLs for crumbs without a path", () => {
    const list = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Georgia" },
      { name: "Atlanta" },
    ]);
    const items = list.itemListElement as Record<string, unknown>[];
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(items[0].item).toBe("https://areazips.com/");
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
    const app = webApplicationJsonLd("Tool", "/zip-code-map/");
    expect(app.url).toBe("https://areazips.com/zip-code-map/");
    expect(app.offers).toEqual({
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    });
  });
});
