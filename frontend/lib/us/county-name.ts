/**
 * Short county names for narrow tables: "Harris County" → "Harris".
 * Only the display is shortened; exports keep the full Census name.
 */

/** Endings that only say what kind of county it is (longest first). */
export const COUNTY_SUFFIXES = [
  " City and Borough",
  " Planning Region",
  " Census Area",
  " Municipality",
  " Borough",
  " County",
  " Parish",
] as const;

/**
 * Split a county name into the name and its type ending, e.g.
 * ["Harris", " County"]. Virginia's independent cities ("Richmond city")
 * keep "city", because "Richmond" alone could mean Richmond County.
 */
export function splitCountyName(name: string): [string, string] {
  const suffix = COUNTY_SUFFIXES.find(
    (s) => name.endsWith(s) && name.length > s.length,
  );
  return suffix ? [name.slice(0, -suffix.length), suffix] : [name, ""];
}
