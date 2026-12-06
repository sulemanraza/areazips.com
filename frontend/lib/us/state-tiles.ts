/**
 * US tile map of the hub page: one square per state (+ DC) on a 12 × 8 grid,
 * roughly where the state is. ".." = empty cell. Layout from the approved
 * preview (resources/previews/05-zip-codes-hub.html).
 */
export const STATE_TILE_ROWS: readonly string[] = [
  "AK .. .. .. .. .. .. .. .. .. .. ME",
  ".. .. .. .. .. .. WI .. .. .. VT NH",
  ".. WA ID MT ND MN IL MI .. NY MA ..",
  ".. OR NV WY SD IA IN OH PA NJ CT RI",
  ".. CA UT CO NE MO KY WV VA MD DE ..",
  ".. .. AZ NM KS AR TN NC SC DC .. ..",
  ".. .. .. .. OK LA MS AL GA .. .. ..",
  "HI .. .. .. TX .. .. .. .. FL .. ..",
];

/** Grid cells in reading order: a lowercase state code, or null for an empty cell. */
export function stateTileCells(): (string | null)[] {
  return STATE_TILE_ROWS.flatMap((row) =>
    row.split(" ").map((c) => (c === ".." ? null : c.toLowerCase())),
  );
}
