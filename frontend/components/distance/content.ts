/** Texts of the ZIP code distance page (static HTML). */

import type { IconName } from "@/components/ui/Icon";
import type { FaqItem } from "@/lib/json-ld";
import { formatCount } from "@/lib/search/totals";

export const DISTANCE_USES: readonly {
  icon: IconName;
  title: string;
  text: string;
}[] = [
  {
    icon: "business",
    title: "Delivery and service fees",
    text: "Check how far a customer is from your shop before you quote a delivery or call-out fee.",
  },
  {
    icon: "table",
    title: "Clean up a customer list",
    text: "Paste hundreds of customer ZIPs with your store ZIP and sort them by distance in Excel.",
  },
  {
    icon: "compass",
    title: "Plan routes and territories",
    text: "See which direction each ZIP lies from your office, and group them before you plan visits.",
  },
];

/** Hero checks (**bold** marks); also the WebApplication featureList. */
export function distanceChecks(bulkLimit: string): string[] {
  return [
    "Distance in **miles and km**",
    `**Bulk**: paste up to ${bulkLimit} lines`,
    "Direction, city and county for **both ZIPs**",
    "Download as **Excel** or CSV",
  ];
}

export function distanceFaq(bulkLimit: number): FaqItem[] {
  return [
    {
      question: "How do you calculate the distance between ZIP codes?",
      answer:
        "We take the location of each ZIP code – a point inside its Census 2020 ZIP area, or the post office point for PO Box ZIPs – and measure the straight line between them over the curve of the Earth (great-circle distance).",
    },
    {
      question: "Is this the driving distance?",
      answer:
        "No. It is the straight-line distance. Driving distance depends on roads and is usually longer.",
    },
    {
      question: "Can I calculate many distances at once?",
      answer: `Yes. Open the Bulk list tab and paste one pair per line (“77002, 10001” or “77002 10001”), or one ZIP per line with a “From” ZIP. Up to ${formatCount(bulkLimit)} lines; download the results as Excel or CSV.`,
    },
    {
      question: "Does it work with PO Box ZIP codes?",
      answer:
        "Yes. PO Box and unique ZIPs have no area, so we use the location of their post office or building. That point is approximate.",
    },
    {
      question: "Can I type a city instead of a ZIP code?",
      answer:
        "Yes. Type a city like “Pearland, TX” and we use the middle of its ZIP code locations as the point.",
    },
    {
      question: "How do I find all ZIP codes within a distance?",
      answer:
        "Use the radius tool: enter a ZIP, choose the distance, and get the full list on a map. The result here has a link that opens it with the same ZIP and distance.",
    },
  ];
}
