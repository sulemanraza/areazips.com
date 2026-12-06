import type { LocRow, LocTotals } from "@/lib/search/location-list";
import type { LocationCenter } from "@/lib/us/location-page";

/** What the state / city page gives its tool (plain data, built at build time). */
export type LocationToolData = {
  kind: "state" | "city";
  /** Lowercase state code: the data files to load. */
  state: string;
  stateName: string;
  slug: string | null;
  /** "Texas", "Houston". */
  name: string;
  /** "Texas", "Houston, TX". */
  place: string;
  path: string;
  center: LocationCenter | null;
  /** The city's ZIPs; null = every ZIP of the state. */
  members: string[] | null;
  countyOptions: { fips: string; label: string }[];
  /** New York City: the county filter lists boroughs. */
  boroughs: boolean;
  /** First rows (in the static HTML until the full list is loaded). */
  firstRows: LocRow[];
  totals: LocTotals;
  /** City pages: the downtown ZIP (stats bar). */
  downtownZip: string | null;
  acsLabel: string;
  hudVersion: string;
};
