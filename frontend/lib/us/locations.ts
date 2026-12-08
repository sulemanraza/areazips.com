/**
 * Launch states and cities (see resources/docs/PAGES.md).
 * The list lives in data/{country}/launch.json, shared with the data pipeline (resources/scripts):
 * adding a state or city = adding a row there (plus its data), no new code.
 */

import { COUNTRY } from "@/lib/data/country";
import { LAUNCH as launch } from "@/lib/data/country-launch";

export type State = { code: string; name: string };
export type City = {
  slug: string;
  name: string;
  state: string;
  /** Short name for the page title ("NYC"); else the name. */
  short?: string;
};

/** All states that appear in launch URLs, by lowercase USPS code. */
const STATE_NAMES: Readonly<Record<string, string>> = launch.stateNames;

/** States that get their own page at launch, in display order. */
export const LAUNCH_STATE_CODES: readonly string[] = launch.states;

/** Cities that get their own page at launch, in display order. */
export const LAUNCH_CITIES: readonly City[] = launch.cities.map(
  ({ slug, name, state, short }) => ({
    slug,
    name,
    state,
    ...(short ? { short } : {}),
  }),
);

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
  return LAUNCH_STATE_CODES.includes(code);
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
  return `${COUNTRY.pathPrefix}/zip-codes/${code}/`;
}

/** URL path of a city page, with trailing slash. */
export function cityPath(city: City): string {
  return `${COUNTRY.pathPrefix}/zip-codes/${city.state}/${city.slug}/`;
}
