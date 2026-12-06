/**
 * State and city page content read from the data files at build time
 * (server components only): data/{cc}/pages/*.json + public/data/{cc}/ ZIP
 * and county files. The numbers end up as text in the HTML.
 */

import { existsSync } from "node:fs";
import type {
  CityPageFile,
  StatePageFile,
} from "@/lib/us/location-facts";
import {
  cityPage,
  statePage,
  type LocationInput,
  type LocationPage,
} from "@/lib/us/location-page";
import { acsLabel, stateNameMap } from "./build-data";
import { stateSplits, stateZips } from "./build-examples";
import { buildDataFile, readJsonFile } from "./country-files";

const pages = new Map<string, LocationPage | null>();

function inputFor(state: string): LocationInput {
  return {
    stateZips: stateZips(state),
    splits: stateSplits(state),
    stateName: stateNameMap()[state] ?? state.toUpperCase(),
    acsLabel: acsLabel(),
  };
}

/** Page file, or null when the pipeline wrote none (the page is then not built). */
function pageFile<T>(name: string): T | null {
  const path = buildDataFile("pages", `${name}.json`);
  return existsSync(path) ? readJsonFile<T>(path) : null;
}

function memo(key: string, make: () => LocationPage | null) {
  if (!pages.has(key)) pages.set(key, make());
  return pages.get(key)!;
}

/** Content of a state page, or null if its data is missing. */
export function loadStatePage(state: string): LocationPage | null {
  return memo(state, () => {
    const file = pageFile<StatePageFile>(state);
    return file ? statePage(file, inputFor(state)) : null;
  });
}

/** Content of a city page, or null if its data is missing. */
export function loadCityPage(
  state: string,
  slug: string,
): LocationPage | null {
  return memo(`${state}-${slug}`, () => {
    const file = pageFile<CityPageFile>(`${state}-${slug}`);
    return file ? cityPage(file, inputFor(state)) : null;
  });
}
