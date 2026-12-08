/**
 * Launch list (states and cities with pages) of the current country, from
 * data/{country}/launch.json. Bundled with a static import because client code
 * (city lookup in lib/search/centers.ts) needs it too, and bundlers cannot import a
 * computed path. This registry is the one place that names each country's file:
 * a new country adds one line here; everything else picks it via COUNTRY.dataDir.
 */

import usLaunch from "@/data/us/launch.json";
import { COUNTRY } from "./country";

export type LaunchFile = {
  stateNames: Record<string, string>;
  states: string[];
  cities: { state: string; slug: string; name: string; short?: string }[];
};

const LAUNCH_BY_COUNTRY: Readonly<Record<string, LaunchFile>> = {
  us: usLaunch,
};

/** Launch list of COUNTRY; fails the build if the country has none. */
export const LAUNCH: LaunchFile = (() => {
  const file = LAUNCH_BY_COUNTRY[COUNTRY.dataDir];
  if (!file) throw new Error(`No launch.json for country "${COUNTRY.dataDir}"`);
  return file;
})();
