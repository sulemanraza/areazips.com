/**
 * FAQ of the "ZIP codes by state" hub, from the state counts (states.json)
 * and the launch list. Pure, tested.
 */

import type { StateInfo } from "@/lib/data/loaders";
import type { FaqItem } from "@/lib/json-ld";
import { formatCount } from "@/lib/search/totals";

/** "California, Texas and Florida" */
function andList(names: readonly string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Four questions about ZIP codes by state, answered with the data's numbers. */
export function hubFaq(
  states: readonly StateInfo[],
  launch: readonly string[],
): FaqItem[] {
  const sum = (k: "zips" | "area" | "po") =>
    states.reduce((s, x) => s + x[k], 0);
  const live = launch.flatMap((code) => {
    const s = states.find((x) => x.code === code);
    return s ? [`${s.name} (${formatCount(s.zips)})`] : [];
  });
  const biggest = [...states].sort((a, b) => b.zips - a.zips)[0];
  return [
    {
      question: "How many ZIP codes are there in the US?",
      answer: `Our data has ${formatCount(sum("zips"))} ZIP codes in the 50 states and DC: ${formatCount(sum("area"))} cover an area and ${formatCount(sum("po"))} are only for PO Boxes, one building or one company. Military (APO/FPO) ZIP codes and US territories are not included.`,
    },
    {
      question: "Why are only some states ready?",
      answer: `We check every state page before it goes live, so we add states in batches. Ready now, with their ZIP code counts: ${andList(live)}. The radius tool and the ZIP code map already cover all ${states.length} (50 states and DC).`,
    },
    {
      question: "Can I download all ZIP codes in a state?",
      answer: `Yes. Each state page lists every ZIP code of the state – up to ${formatCount(biggest.zips)} for ${biggest.name} – with city, county, land area and population. Filter it if you like and download it as Excel or CSV; ZIP codes stay text, so leading zeros are kept.`,
    },
    {
      question: "What do the ZIP code maps show?",
      answer: `Census 2020 ZIP Code Tabulation Areas (ZCTAs) for the ${formatCount(sum("area"))} area ZIP codes; the other ${formatCount(sum("po"))} are shown as points. ZCTAs match most ZIP codes closely, but they are not official USPS delivery areas.`,
    },
  ];
}
