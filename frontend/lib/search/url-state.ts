/**
 * Share link: the radius tool settings in the URL hash, e.g.
 * #c=77002|Austin%2C%20TX&r=5,10&u=mi&m=center&s=tx&x=77003&t=po
 * Reading is strict: anything unknown, too long or out of range is dropped.
 */

import type { Unit } from "./geo";
import { INCLUSION_MODES, type InclusionMode, type ZipType } from "./inclusion";
import { MAX_QUERY_LENGTH } from "@/lib/us/zip-input";
import {
  BULK_LIMIT,
  MAX_CENTERS,
  MAX_RINGS,
  RADIUS_MAX,
  RADIUS_MIN,
  RADIUS_STEP,
} from "@/lib/site";

export type ShareState = {
  /** What is in each center field ("77002", "Austin, TX", "29.75,-95.36"). */
  centers: string[];
  rings: number[];
  unit: Unit;
  mode: InclusionMode;
  /** Lowercase state code for the state filter, or null for all states. */
  state: string | null;
  /** ZIPs the user removed from the result. */
  excluded: string[];
  tab: ZipType;
};

/** Round a radius to the RADIUS_STEP grid (0.5 → 7.3 becomes 7.5). */
export function snapRadius(value: number): number {
  return Math.round(value / RADIUS_STEP) * RADIUS_STEP;
}

/** Ring values: in range, at most MAX_RINGS, ascending, no duplicates. */
export function cleanRings(values: readonly number[]): number[] {
  const ok = values
    .filter((n) => Number.isFinite(n) && n >= RADIUS_MIN && n <= RADIUS_MAX)
    .map(snapRadius);
  return [...new Set(ok)].sort((a, b) => a - b).slice(0, MAX_RINGS);
}

/** Hash string (with leading "#") for a share link. */
export function encodeShareState(s: ShareState): string {
  const parts = [
    `c=${s.centers.map((c) => encodeURIComponent(c)).join("|")}`,
    `r=${s.rings.join(",")}`,
    `u=${s.unit}`,
    `m=${s.mode}`,
  ];
  if (s.state) parts.push(`s=${s.state}`);
  if (s.excluded.length) parts.push(`x=${s.excluded.join(",")}`);
  if (s.tab === "po") parts.push("t=po");
  return `#${parts.join("&")}`;
}

function readParams(hash: string): Map<string, string> {
  const params = new Map<string, string>();
  for (const kv of hash.replace(/^#/, "").split("&")) {
    const i = kv.indexOf("=");
    if (i > 0) params.set(kv.slice(0, i), kv.slice(i + 1));
  }
  return params;
}

function decodeCenters(raw: string): string[] {
  return raw
    .split("|")
    .slice(0, MAX_CENTERS)
    .map((c) => {
      try {
        return decodeURIComponent(c).trim().slice(0, MAX_QUERY_LENGTH);
      } catch {
        return ""; // broken %-escape: drop this center
      }
    })
    .filter((c) => c !== "");
}

/**
 * Settings from a hash, or null if the hash is not a share link
 * (e.g. "#tool" from the header button). Missing values are left out.
 */
export function decodeShareState(hash: string): Partial<ShareState> | null {
  const p = readParams(hash);
  const c = p.get("c");
  if (c === undefined) return null;
  const out: Partial<ShareState> = { centers: decodeCenters(c) };
  const rings = cleanRings((p.get("r") ?? "").split(",").map(Number));
  if (rings.length) out.rings = rings;
  const u = p.get("u");
  if (u === "mi" || u === "km") out.unit = u;
  const m = p.get("m");
  if (m && (INCLUSION_MODES as readonly string[]).includes(m)) {
    out.mode = m as InclusionMode;
  }
  const s = p.get("s");
  if (s && /^[a-z]{2}$/.test(s)) out.state = s;
  const x = p.get("x");
  if (x) {
    out.excluded = [...new Set(x.split(","))]
      .filter((z) => /^\d{5}$/.test(z))
      .slice(0, BULK_LIMIT);
  }
  if (p.get("t") === "po") out.tab = "po";
  return out;
}
