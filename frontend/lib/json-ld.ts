import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./site";
import { absoluteUrl } from "./seo";

/** A schema.org object ready for JSON-LD. */
export type JsonLdObject = Record<string, unknown>;

export type Crumb = { name: string; path?: string };
export type FaqItem = { question: string; answer: string };

/**
 * Serialize JSON-LD safely for a <script> tag. "<" is escaped so text from
 * data can never close the script element early.
 */
export function serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** WebSite + Organization, shown once in the root layout. */
export function siteJsonLd(): JsonLdObject[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: absoluteUrl("/icon-512.png"),
    },
  ];
}

/**
 * BreadcrumbList. Crumbs without a path (e.g. the current page or a state
 * without its own page) get no "item" URL, as schema.org allows for the last one.
 */
export function breadcrumbJsonLd(crumbs: readonly Crumb[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      ...(crumb.path ? { item: absoluteUrl(crumb.path) } : {}),
    })),
  };
}

/** FAQPage – only for questions that are visible on the page. */
export function faqJsonLd(items: readonly FaqItem[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** WebApplication for the four tool pages (free offer). */
export function webApplicationJsonLd(name: string, path: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    url: absoluteUrl(path),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}
