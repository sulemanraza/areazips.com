import type { LocationPage } from "@/lib/us/location-page";

/**
 * What the state / city page gives its tool (plain data, built at build time):
 * the page's own fields, plus four values of its summary. Not the whole
 * summary: its county groups hold every ZIP and would bloat the page's data.
 */
export type LocationToolData = Pick<
  LocationPage,
  | "kind"
  | "state"
  | "slug"
  | "name"
  | "place"
  | "path"
  | "center"
  | "members"
  | "countyOptions"
  | "firstRows"
  | "totals"
> & {
  /** New York City: the county filter lists boroughs. */
  boroughs: boolean;
  /** City pages: the downtown ZIP (stats bar). */
  downtownZip: string | null;
  acsLabel: string;
  hudVersion: string;
};
