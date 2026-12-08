import {
  CONTACT_EMAIL,
  FOUNDER,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "./site";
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

/** Node ids, so pages can point at the one Organization / Person. */
const ORG_ID = `${SITE_URL}/#organization`;
const FOUNDER_ID = `${SITE_URL}/about/#founder`;

/** WebSite + Organization, shown once in the root layout. */
export function siteJsonLd(): JsonLdObject[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
      publisher: { "@id": ORG_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": ORG_ID,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: absoluteUrl("/icon-512.png"),
      email: CONTACT_EMAIL,
    },
  ];
}

/** AboutPage about the Organization + the founder as a Person (/about/). */
export function aboutJsonLd(path: string): JsonLdObject[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      url: absoluteUrl(path),
      about: { "@id": ORG_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": FOUNDER_ID,
      name: FOUNDER.name,
      url: FOUNDER.url,
      sameAs: [FOUNDER.url],
      jobTitle: FOUNDER.role,
      worksFor: { "@id": ORG_ID },
    },
  ];
}

/** ContactPage pointing at the Organization (which carries the email). */
export function contactJsonLd(path: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    url: absoluteUrl(path),
    about: { "@id": ORG_ID },
  };
}

/**
 * BreadcrumbList. Google needs a URL on every item but the last, so a crumb
 * without a path (a state with no page yet) is left out of the JSON-LD – the
 * visible trail still shows it as plain text.
 */
export function breadcrumbJsonLd(crumbs: readonly Crumb[]): JsonLdObject {
  const last = crumbs.length - 1;
  const listed = crumbs.filter((crumb, i) => crumb.path || i === last);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: listed.map((crumb, i) => ({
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
