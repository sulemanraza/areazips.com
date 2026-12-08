/** Texts of the county by ZIP code page (static HTML). */

import type { IconName } from "@/components/ui/Icon";
import type { FaqItem } from "@/lib/json-ld";
import { formatCount } from "@/lib/search/totals";

/** "Why some ZIP codes have more than one county": three cards. */
export const WHY_SPLIT: readonly {
  icon: IconName;
  title: string;
  text: string;
}[] = [
  {
    icon: "county",
    title: "ZIP codes ignore county lines",
    text: "USPS draws ZIP codes for mail delivery, not to match counties. Many ZIPs near a county line have addresses in two or more counties.",
  },
  {
    icon: "business",
    title: "Address share",
    text: "The HUD-USPS file counts addresses. In ZIP 77083, 61.7% of the addresses are in Harris County, so Harris is its main county for most uses.",
  },
  {
    icon: "land-area",
    title: "Land share",
    text: "The Census file measures land. A ZIP can have most of its land in one county but most of its homes in another, so the two shares can differ.",
  },
];

/** Hero checks (**bold** marks); also the WebApplication featureList. */
export function countyChecks(bulkLimit: string): string[] {
  return [
    "County, **FIPS code** and state",
    "**Split ZIPs** with the share in each county",
    `**Bulk**: up to ${bulkLimit} ZIP codes`,
    "Download as **Excel** or CSV",
  ];
}

export function countyFaq(bulkLimit: number, hudVersion: string): FaqItem[] {
  return [
    {
      question: "What county is this ZIP code in?",
      answer:
        "Type the ZIP code in the box. You get the county name, the county FIPS code and the state. If the ZIP crosses a county line, you see the share in each county.",
    },
    {
      question: "Can a ZIP code be in two counties?",
      answer:
        "Yes. ZIP codes follow mail routes, not county lines. We show every county a ZIP is in, with the share of addresses in each and, separately, the share of land.",
    },
    {
      question: "What is a county FIPS code?",
      answer:
        "A 5-digit code for each US county. The first 2 digits are the state (48 is Texas) and the last 3 are the county (48201 is Harris County). It is used in data files and government forms.",
    },
    {
      question: "Can I look up counties for a whole list of ZIP codes?",
      answer: `Yes. Open the Bulk list tab, paste up to ${formatCount(bulkLimit)} ZIP codes and download the results as Excel or CSV. ZIP codes and FIPS codes stay as text, so leading zeros are kept.`,
    },
    {
      question: "Which county should I use for a split ZIP?",
      answer:
        "Most people use the county with the biggest address share – that is the main county we show. For taxes or legal matters, check the exact street address with the county.",
    },
    {
      question: "Where does the county data come from?",
      answer: `Address shares come from the HUD-USPS ZIP–County crosswalk (${hudVersion}). Land shares come from the Census 2020 ZCTA–county relationship file. In Connecticut, HUD uses the 9 planning regions that replaced counties in 2022, while the Census land shares use the 8 former counties.`,
    },
  ];
}
