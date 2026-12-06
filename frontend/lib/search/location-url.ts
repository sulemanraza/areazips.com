/**
 * Link state of a state / city page in the URL hash: the list filters and the
 * picked ZIP, e.g. "#c=48201&t=area&q=katy&zip=77494". The county cards link
 * this way ("#zip=77002", "#c=48201"). Reading is strict and never throws.
 */

import { MAX_QUERY_LENGTH } from "@/lib/us/zip-input";
import { NO_FILTER, type LocFilter, type TypeFilter } from "./location-list";

export type LocLink = { filter: LocFilter; zip: string | null };

const TYPES: readonly TypeFilter[] = ["all", "area", "po"];

/** Read the hash; unknown keys and bad values are ignored. */
export function decodeLocHash(hash: string): LocLink {
  const filter: LocFilter = { ...NO_FILTER };
  let zip: string | null = null;
  for (const part of hash.replace(/^#/, "").split("&")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    let value: string;
    try {
      value = decodeURIComponent(part.slice(i + 1)).trim();
    } catch {
      continue; // broken %-escape
    }
    const key = part.slice(0, i);
    if (key === "zip" && /^\d{5}$/.test(value)) zip = value;
    if (key === "q") filter.q = value.slice(0, MAX_QUERY_LENGTH);
    if (key === "c" && /^\d{5}$/.test(value)) filter.county = value;
    if (key === "t" && (TYPES as string[]).includes(value))
      filter.type = value as TypeFilter;
  }
  return { filter, zip };
}

/** Hash for the current filters and ZIP ("" when nothing is set). */
export function encodeLocHash({ filter, zip }: LocLink): string {
  const parts: string[] = [];
  if (filter.q.trim()) parts.push(`q=${encodeURIComponent(filter.q.trim())}`);
  if (filter.type !== "all") parts.push(`t=${filter.type}`);
  if (filter.county) parts.push(`c=${filter.county}`);
  if (zip) parts.push(`zip=${zip}`);
  return parts.length ? `#${parts.join("&")}` : "";
}
