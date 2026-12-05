/**
 * The ZIP code map's link state in the URL hash: "#zip=77002" (one ZIP) or
 * "#q=Pasadena" (a search: ZIP, city or county). Other pages link here this way
 * (the state hub's search box), so reading is strict and never throws.
 */

import { MAX_QUERY_LENGTH } from "@/lib/us/zip-input";

export type MapLink = { zip: string } | { q: string } | null;

/** Read "#zip=…" / "#q=…"; anything else (or broken) gives null. */
export function decodeMapHash(hash: string): MapLink {
  const body = hash.replace(/^#/, "");
  const i = body.indexOf("=");
  if (i < 0) return null;
  const key = body.slice(0, i);
  let value: string;
  try {
    value = decodeURIComponent(body.slice(i + 1).split("&")[0]).trim();
  } catch {
    return null; // broken %-escape
  }
  value = value.slice(0, MAX_QUERY_LENGTH);
  if (key === "zip") return /^\d{5}$/.test(value) ? { zip: value } : null;
  if (key === "q") return value ? { q: value } : null;
  return null;
}

/** Hash for a link (with "#"). */
export function encodeMapHash(link: NonNullable<MapLink>): string {
  return "zip" in link
    ? `#zip=${link.zip}`
    : `#q=${encodeURIComponent(link.q)}`;
}
