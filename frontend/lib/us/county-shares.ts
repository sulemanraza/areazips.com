/**
 * County answer for a ZIP (US): main county, its share, and the other counties
 * a split ZIP reaches. HUD address shares decide (like the pipeline's primary
 * county); Census land shares are shown separately. Pure functions (tested).
 */

import type { CountyShare, CountySplit } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";

/** Share 0..1 as a percent with one decimal: 0.617 → 61.7 (exports, labels). */
export function sharePercent(share: number): number {
  return Math.round(share * 1000) / 10;
}

/** "61.7%" (one decimal). */
export function formatShare(share: number): string {
  return `${sharePercent(share).toFixed(1)}%`;
}

export type CountyAnswer = {
  /** Main county (largest HUD address share, else the ZIP's own county). */
  county: { name: string; fips: string };
  /** Its HUD address share, or null when the ZIP is not in the HUD file. */
  share: number | null;
  /** The other counties of a split ZIP, largest first (HUD). */
  others: CountyShare[];
};

/** Main county, share and the other counties of a ZIP. */
export function countyAnswer(
  z: ZipRecord,
  split: CountySplit | null,
): CountyAnswer {
  const hud = split?.hud ?? [];
  if (!hud.length) {
    return {
      county: { name: z.county, fips: z.countyFips },
      share: null,
      others: [],
    };
  }
  const [main, ...others] = hud;
  return {
    county: { name: main.name, fips: main.fips },
    share: main.share,
    others,
  };
}

/** "Fort Bend County (38.3%); Brazoria County (0.1%)" – for tables and exports. */
export function othersText(others: readonly CountyShare[]): string {
  return others.map((c) => `${c.name} (${formatShare(c.share)})`).join("; ");
}

/** ZIPs whose main county is `fips`, except `zip`, sorted by ZIP. */
export function zipsInCounty(
  zips: readonly ZipRecord[],
  fips: string,
  except: string,
): ZipRecord[] {
  return zips
    .filter((z) => z.countyFips === fips && z.zip !== except)
    .sort((a, b) => a.zip.localeCompare(b.zip));
}
