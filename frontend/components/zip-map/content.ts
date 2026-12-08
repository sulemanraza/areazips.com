/** Texts of the ZIP code map page (static HTML). Numbers come from the data. */

import type { IconName } from "@/components/ui/Icon";
import type { FaqItem } from "@/lib/json-ld";
import { formatCount } from "@/lib/search/totals";

export const HOW_TO_READ: readonly {
  icon: IconName;
  title: string;
  text: string;
}[] = [
  {
    icon: "zip-area",
    title: "ZIP areas",
    text: "Each shape is a Census 2020 ZIP Code Tabulation Area (ZCTA). It matches the area a ZIP code covers for most addresses, but it is not an official USPS delivery area, and USPS can change routes at any time.",
  },
  {
    icon: "pobox",
    title: "Small squares",
    text: "PO Box, single-building and company ZIP codes have no area. They are shown as small squares at their approximate location, often the post office.",
  },
  {
    icon: "population",
    title: "Colors",
    text: "Population and land area use five groups with about the same number of ZIPs in the state, from light to dark. Grey means no data. County colors show where county lines run; counties that touch never share a color.",
  },
];

/** Hero checks (**bold** marks); also the WebApplication featureList. */
export const MAP_CHECKS: readonly string[] = [
  "ZIP areas from **Census 2020**",
  "Color by **population, land area** or county",
  "**Neighboring ZIPs** for every ZIP area",
  "Download the **ZIPs in view** as Excel",
];

/** The six FAQ answers (ZIP count and ACS years from the data files). */
export function mapFaq(zipCount: number, acsLabel: string): FaqItem[] {
  return [
    {
      question: "Is there a ZIP code map of the USA?",
      answer: `Yes. This map covers all ${formatCount(zipCount)} ZIP codes in the 50 states and DC. It opens with the state outlines; pick a state, click one, or search a ZIP code, city or county to load that state’s ZIP code areas.`,
    },
    {
      question: "How do I see the boundary of one ZIP code?",
      answer:
        "Type the ZIP code in the search box. The map zooms to it and its neighbors, draws its border in yellow and shows its city, county, land area and population. Neighbors are ZIP codes whose shapes share a border with it.",
    },
    {
      question: "Why does a ZIP code have no area?",
      answer:
        "Some ZIP codes are only for PO Boxes, one building or one company. They have no area, so the map shows them as small squares. You can hide them with the “PO Box and unique ZIPs” switch.",
    },
    {
      question: "Can I download the ZIP codes on the map?",
      answer:
        "Yes. The list next to the map always shows the ZIP codes in the part of the map you are looking at. Download it as Excel (ZIP codes stay text, so leading zeros are kept) or CSV, or copy the ZIP codes.",
    },
    {
      question: "Are these the official USPS ZIP code boundaries?",
      answer:
        "No. USPS does not publish ZIP code boundaries. This is a ZCTA map: the shapes are Census 2020 ZCTAs (ZIP Code Tabulation Areas), which match most ZIP codes closely but not exactly.",
    },
    {
      question: "Where does the ZIP code population come from?",
      answer: `Population is the ${acsLabel} estimate for each ZCTA, land area comes from the Census 2020 ZCTA files, and the county is the one with the most addresses in the HUD-USPS ZIP–county file. Each source and its date is on the Data sources page.`,
    },
  ];
}
