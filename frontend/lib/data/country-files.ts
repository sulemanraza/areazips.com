/**
 * Read this country's data files from disk at build time (server components, tests).
 * Node only: never import it from a client component. Paths come from lib/data/country.ts,
 * so no file names a country folder directly.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BUILD_DATA_DIR, PUBLIC_DATA_DIR } from "./country";

/** Absolute path of a file in public/data/{country}/ (cwd = frontend/ in next build and vitest). */
export function publicDataFile(...parts: string[]): string {
  return join(process.cwd(), PUBLIC_DATA_DIR, ...parts);
}

/** Absolute path of a file in data/{country}/ (build-time only, not shipped). */
export function buildDataFile(...parts: string[]): string {
  return join(process.cwd(), BUILD_DATA_DIR, ...parts);
}

/** Parse a JSON data file. The caller gives the type; the pipeline defines the shape. */
export function readJsonFile<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}
