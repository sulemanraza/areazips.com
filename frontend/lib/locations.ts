/**
 * Launch states and cities (see resources/docs/PAGES.md).
 * Adding a state or city = adding a row here (plus its data), no new code.
 */

export type State = { code: string; name: string };
export type City = { slug: string; name: string; state: string };

/** All states that appear in launch URLs, by lowercase USPS code. */
const STATE_NAMES: Readonly<Record<string, string>> = {
  az: "Arizona",
  ca: "California",
  fl: "Florida",
  ga: "Georgia",
  il: "Illinois",
  nj: "New Jersey",
  nv: "Nevada",
  ny: "New York",
  tn: "Tennessee",
  tx: "Texas",
  wa: "Washington",
};

/** States that get their own page at launch, in display order. */
export const LAUNCH_STATE_CODES = ["ca", "tx", "fl", "ny", "nj"] as const;

/** Cities that get their own page at launch, in display order. */
export const LAUNCH_CITIES: readonly City[] = [
  { slug: "new-york", name: "New York City", state: "ny" },
  { slug: "chicago", name: "Chicago", state: "il" },
  { slug: "dallas", name: "Dallas", state: "tx" },
  { slug: "atlanta", name: "Atlanta", state: "ga" },
  { slug: "los-angeles", name: "Los Angeles", state: "ca" },
  { slug: "orlando", name: "Orlando", state: "fl" },
  { slug: "miami", name: "Miami", state: "fl" },
  { slug: "nashville", name: "Nashville", state: "tn" },
  { slug: "las-vegas", name: "Las Vegas", state: "nv" },
  { slug: "houston", name: "Houston", state: "tx" },
  { slug: "phoenix", name: "Phoenix", state: "az" },
  { slug: "seattle", name: "Seattle", state: "wa" },
  { slug: "san-diego", name: "San Diego", state: "ca" },
  { slug: "austin", name: "Austin", state: "tx" },
  { slug: "san-antonio", name: "San Antonio", state: "tx" },
];

/** Full state record for a lowercase code, or undefined if unknown. */
export function getState(code: string): State | undefined {
  const name = STATE_NAMES[code];
  return name ? { code, name } : undefined;
}

/** States that have a page at launch. */
export function getLaunchStates(): State[] {
  return LAUNCH_STATE_CODES.map((code) => ({ code, name: STATE_NAMES[code] }));
}

/** True if the state has its own page (so links to it are safe). */
export function hasStatePage(code: string): boolean {
  return (LAUNCH_STATE_CODES as readonly string[]).includes(code);
}

/** Launch city by state code + slug, or undefined. */
export function getCity(state: string, slug: string): City | undefined {
  return LAUNCH_CITIES.find((c) => c.state === state && c.slug === slug);
}

/** "TX" style label for a state code. */
export function stateAbbr(code: string): string {
  return code.toUpperCase();
}

/** URL path of a state page, with trailing slash. */
export function statePath(code: string): string {
  return `/zip-codes/${code}/`;
}

/** URL path of a city page, with trailing slash. */
export function cityPath(city: City): string {
  return `/zip-codes/${city.state}/${city.slug}/`;
}
