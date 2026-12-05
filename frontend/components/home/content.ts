import { formatCount } from "@/lib/search/totals";
/**
 * Text for the home page sections (ported from resources/previews/01-home.html).
 * Wording checked against CLAUDE.md §6: no claims about other tools, no unverifiable numbers.
 */

import type { IconName } from "@/components/ui/Icon";
import type { FaqItem } from "@/lib/json-ld";
import { INCLUSION_MODES } from "@/lib/search/inclusion";
import { BULK_LIMIT, DEFAULT_RINGS, MAX_CENTERS, MAX_RINGS } from "@/lib/site";

const [R1, R2, R3] = DEFAULT_RINGS.mi;
const MODE_COUNT = INCLUSION_MODES.length;

/** "5, 10, or 20" – the default ring sizes, so example numbers follow lib/site.ts. */
export const EXAMPLE_MILES = `${R1}, ${R2}, or ${R3}`;

export const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "radius",
    title: `Up to ${MAX_RINGS} rings in one search`,
    text: `Compare ${R1}, ${R2} and ${R3} miles side by side. Each ZIP is tagged with its ring, so you can price delivery zones or plan ads by distance.`,
  },
  {
    icon: "multi-center",
    title: "Several centers, one list",
    text: `Add up to ${MAX_CENTERS} stores, clinics or warehouses. A ZIP inside two circles is listed once, under its nearest center.`,
  },
  {
    icon: "zip-area",
    title: `${MODE_COUNT} ways to count a ZIP`,
    text: "Count a ZIP when its center point is inside, when any part touches the circle, or only when the whole ZIP fits.",
  },
  {
    icon: "paste",
    title: "Paste a ZIP list",
    text: `Paste up to ${formatCount(BULK_LIMIT)} customer or store ZIP codes and see how far each one is from your nearest center.`,
  },
  {
    icon: "download",
    title: "Exports that keep leading zeros",
    text: "The Excel file keeps leading zeros, so 02134 stays 02134. Also CSV, KML, GeoJSON, a map image and a list for ads.",
  },
  {
    icon: "pobox",
    title: "PO Box and unique ZIPs kept apart",
    text: "PO Box, university and company ZIPs have no area. They get their own tab, so they don’t get lost or end up in your ad targets.",
  },
];

export const NEAR_ME_MILES = [5, 10, 15, 20, 25, 50] as const;

export const USE_CASES: { title: string; text: string }[] = [
  {
    title: "Local ads",
    text: "Target only the ZIPs near your store on Google and Meta, without PO Box ZIPs.",
  },
  {
    title: "Delivery zones",
    text: `Set fees by ring: 0 to ${R1} miles free, ${R1} to ${R2} miles a flat fee.`,
  },
  {
    title: "Sales territories",
    text: "Split ZIPs between reps by nearest office or warehouse.",
  },
  {
    title: "Service areas",
    text: "Show customers exactly which ZIP codes you cover.",
  },
  {
    title: "Direct mail",
    text: "Build a mailing list by ZIP code, nearest first, with population.",
  },
];

export const TOOL_LINKS: { href: string; title: string; text: string }[] = [
  {
    href: "/zip-code-distance/",
    title: "ZIP distance calculator",
    text: "Miles or km between two ZIP codes",
  },
  {
    href: "/zip-code-map/",
    title: "US ZIP code map",
    text: "Every ZIP area on a map",
  },
  {
    href: "/county-by-zip-code/",
    title: "County by ZIP code",
    text: "County for any ZIP, with address share",
  },
  {
    href: "/zip-codes/",
    title: "ZIP codes by state",
    text: "All ZIP codes in a state",
  },
  {
    href: "/zip-code-distance/#bulk",
    title: "Bulk ZIP distance",
    text: "Paste a list, get every distance",
  },
  {
    href: "/county-by-zip-code/#bulk",
    title: "Bulk county lookup",
    text: "Counties for a whole list",
  },
  {
    href: "/zip-codes/tx/houston/",
    title: "ZIP codes by city",
    text: "All ZIPs in a city, with a map",
  },
  {
    href: "/data-sources/",
    title: "Data sources",
    text: "Where every number comes from",
  },
];

/** FAQ answers; `acs` is the ACS label from data/{country}/sources.json. */
export function homeFaq(acs: string): FaqItem[] {
  return [
    {
      question: "How do I find all ZIP codes within a radius?",
      answer:
        "Type a ZIP code or city, set the distance, and the map and list update right away. ZIPs are sorted nearest first, with totals at the top.",
    },
    {
      question: "Is the distance straight-line or driving?",
      answer:
        "Straight-line (as the crow flies), from your center to each ZIP code’s location point. It is not driving distance.",
    },
    {
      question: `How do the ${MODE_COUNT} inclusion modes differ?`,
      answer:
        "“Center is inside” counts a ZIP when its location point is in the circle. “Any part is inside” also counts ZIPs that only touch the edge. “Entire ZIP is inside” needs the whole ZIP area inside the circle.",
    },
    {
      question: "What are PO Box and unique ZIP codes?",
      answer:
        "ZIP codes for PO Boxes, one building, a university or a big company. They have no area on the Census map, so AreaZips shows them as small squares in their own tab. Their location is approximate (often the post office or city center), so they can appear in many radius searches. “Copy for Ads” leaves them out.",
    },
    {
      question: "Will Excel strip leading zeros from Northeast ZIPs?",
      answer:
        "No. The Excel file stores ZIP codes as text, so 02134 and 07030 stay the same.",
    },
    {
      question: "Where does the data come from?",
      answer: `ZIP shapes and locations are from the US Census Bureau (2020 ZCTAs), population is the ${acs} ZCTA estimate, county shares are from HUD, and PO Box ZIP locations and city names are from GeoNames (CC BY 4.0).`,
    },
    {
      question: "Are these official USPS delivery boundaries?",
      answer:
        "No. USPS does not publish ZIP boundaries. The shapes are Census ZCTAs (ZIP Code Tabulation Areas), which match most ZIP codes closely.",
    },
    {
      question: "Is AreaZips free?",
      answer:
        "Yes. No account and no export limits. The site is paid for by ads.",
    },
  ];
}
