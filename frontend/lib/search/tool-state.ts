/**
 * Settings of the radius tool and every change the user can make to them.
 * A plain reducer (no React import) so the rules are easy to test.
 */

import { COUNTRY } from "@/lib/data/country";
import type { LatLng, Unit } from "./geo";
import { KM_PER_MILE } from "./geo";
import type { InclusionMode, ZipType } from "./inclusion";
import {
  DEFAULT_CENTER_QUERY,
  DEFAULT_RINGS,
  MAX_CENTERS,
  MAX_RINGS,
  RADIUS_MAX,
  RADIUS_MIN,
} from "@/lib/site";
import type { NameChoices } from "./map-search";
import { snapRadius, type ShareState } from "./url-state";

export type CenterField = {
  /** Stable key for React lists. */
  id: number;
  query: string;
  point: LatLng | null;
  error: string | null;
  /** "Did you mean" list when the text is a name in several states (GUI audit A). */
  choices?: NameChoices | null;
  /** Text waiting for a lookup (Enter, leaving the field, submit, share link); null = none. */
  pending: string | null;
  /** Text that `point` / `error` belong to; repeats of it are not looked up again. */
  resolvedFor: string | null;
};

export type ToolState = {
  centers: CenterField[];
  rings: number[];
  unit: Unit;
  mode: InclusionMode;
  stateFilter: string | null;
  excluded: ReadonlySet<string>;
  tab: ZipType;
  nextId: number;
};

export type ToolAction =
  | { type: "setQuery"; id: number; query: string }
  | { type: "commit"; id: number }
  | { type: "submit" }
  | {
      type: "resolved";
      id: number;
      query: string;
      point: LatLng | null;
      error: string | null;
      choices?: NameChoices | null;
    }
  | { type: "placeCenter"; point: LatLng; query: string }
  | { type: "addCenter" }
  | { type: "removeCenter"; id: number }
  | { type: "setRingCount"; count: number }
  | { type: "setRing"; index: number; value: number }
  | { type: "sortRings" }
  | { type: "setRadius"; miles: number }
  | { type: "setUnit"; unit: Unit }
  | { type: "setMode"; mode: InclusionMode }
  | { type: "setStateFilter"; state: string | null }
  | { type: "setExcluded"; zips: readonly string[]; excluded: boolean }
  | { type: "setTab"; tab: ZipType }
  | { type: "restore"; share: Partial<ShareState> };

function field(id: number, query: string): CenterField {
  const q = query.trim();
  return {
    id,
    query,
    point: null,
    error: null,
    pending: q || null,
    resolvedFor: null,
  };
}

/**
 * Mark a field's text for lookup. Unchanged text is skipped; an empty field is
 * cleared quietly, except on submit (then it gets "Enter a ZIP code or city.").
 */
function commitField(c: CenterField, submit: boolean): CenterField {
  const q = c.query.trim();
  if (q === c.resolvedFor && (q !== "" || !submit))
    return { ...c, pending: null };
  if (q === "" && !submit) {
    return {
      ...c,
      point: null,
      error: null,
      choices: null,
      pending: null,
      resolvedFor: "",
    };
  }
  return { ...c, pending: q };
}

/** Starting settings: one example center, 2 rings (5 and 10 miles). */
export function initialToolState(): ToolState {
  return {
    // Not looked up yet: the page first checks for a share link (it wins over the example).
    centers: [{ ...field(0, DEFAULT_CENTER_QUERY), pending: null }],
    rings: [
      DEFAULT_RINGS[COUNTRY.defaultUnit][0],
      DEFAULT_RINGS[COUNTRY.defaultUnit][1],
    ],
    unit: COUNTRY.defaultUnit,
    mode: "center",
    stateFilter: null,
    excluded: new Set(),
    tab: "area",
    nextId: 1,
  };
}

/** Clamp a ring value to the allowed range, in 0.5 steps. */
export function clampRadius(value: number): number {
  return Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, snapRadius(value)));
}

/** Index of the center a map click / "My location" should fill: first empty, else the last. */
export function targetCenterIndex(centers: readonly CenterField[]): number {
  const empty = centers.findIndex((c) => c.query.trim() === "");
  return empty >= 0 ? empty : centers.length - 1;
}

function updateCenter(
  s: ToolState,
  id: number,
  patch: Partial<CenterField>,
): ToolState {
  return {
    ...s,
    centers: s.centers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  };
}

function changeRingCount(s: ToolState, count: number): ToolState {
  const n = Math.max(1, Math.min(MAX_RINGS, count));
  const defaults = DEFAULT_RINGS[s.unit];
  const rings = s.rings.slice(0, n);
  while (rings.length < n) {
    const last = rings[rings.length - 1] ?? 0;
    rings.push(clampRadius(Math.max(defaults[rings.length], last + 5)));
  }
  return { ...s, rings };
}

function changeUnit(s: ToolState, unit: Unit): ToolState {
  if (unit === s.unit) return s;
  const k = unit === "km" ? KM_PER_MILE : 1 / KM_PER_MILE;
  return { ...s, unit, rings: s.rings.map((r) => clampRadius(r * k)) };
}

/**
 * Center fields to start with. A share link always wins over the 77002 example:
 * a link without valid centers gives one empty field, never the example.
 */
export function startQueries(share: Partial<ShareState> | null): string[] {
  if (!share) return [DEFAULT_CENTER_QUERY];
  return share.centers?.length ? share.centers : [""];
}

function restore(s: ToolState, share: Partial<ShareState>): ToolState {
  const queries = startQueries(share);
  return {
    ...s,
    centers: queries.map((q, i) => field(i, q)),
    nextId: queries.length,
    rings: share.rings ?? s.rings,
    unit: share.unit ?? s.unit,
    mode: share.mode ?? s.mode,
    stateFilter: share.state ?? null,
    excluded: new Set(share.excluded ?? []),
    tab: share.tab ?? "area",
  };
}

/** Apply one user change to the tool settings. */
export function toolReducer(s: ToolState, a: ToolAction): ToolState {
  switch (a.type) {
    case "setQuery":
      return updateCenter(s, a.id, { query: a.query });
    case "commit":
      return {
        ...s,
        centers: s.centers.map((c) =>
          c.id === a.id ? commitField(c, false) : c,
        ),
      };
    case "submit":
      return { ...s, centers: s.centers.map((c) => commitField(c, true)) };
    case "resolved": {
      // Ignore answers for text the user has changed since.
      const c = s.centers.find((f) => f.id === a.id);
      if (!c || c.pending !== a.query) return s;
      return updateCenter(s, a.id, {
        point: a.point,
        error: a.error,
        choices: a.choices ?? null,
        pending: null,
        resolvedFor: a.query,
      });
    }
    case "placeCenter": {
      const c = s.centers[targetCenterIndex(s.centers)];
      return updateCenter(s, c.id, {
        query: a.query,
        point: a.point,
        error: null,
        choices: null,
        pending: null,
        resolvedFor: a.query,
      });
    }
    case "addCenter":
      if (s.centers.length >= MAX_CENTERS) return s;
      return {
        ...s,
        centers: [...s.centers, field(s.nextId, "")],
        nextId: s.nextId + 1,
      };
    case "removeCenter":
      if (s.centers.length <= 1) return s;
      return { ...s, centers: s.centers.filter((c) => c.id !== a.id) };
    case "setRingCount":
      return changeRingCount(s, a.count);
    case "setRing":
      return {
        ...s,
        rings: s.rings.map((r, i) =>
          i === a.index ? clampRadius(a.value) : r,
        ),
      };
    case "sortRings": {
      // Equal values stay: removing one would change the ring count behind the user's back.
      const sorted = [...s.rings].sort((x, y) => x - y);
      return sorted.every((r, i) => r === s.rings[i])
        ? s
        : { ...s, rings: sorted };
    }
    case "setRadius":
      return { ...s, unit: "mi", rings: [clampRadius(a.miles)] };
    case "setUnit":
      return changeUnit(s, a.unit);
    case "setMode":
      return { ...s, mode: a.mode };
    case "setStateFilter":
      return { ...s, stateFilter: a.state };
    case "setExcluded": {
      const excluded = new Set(s.excluded);
      for (const z of a.zips) {
        if (a.excluded) excluded.add(z);
        else excluded.delete(z);
      }
      return { ...s, excluded };
    }
    case "setTab":
      return { ...s, tab: a.tab };
    case "restore":
      return restore(s, a.share);
  }
}

/** The settings that go into a share link. */
export function toShareState(s: ToolState): ShareState {
  return {
    centers: s.centers.map((c) => c.query.trim()).filter((q) => q !== ""),
    rings: s.rings,
    unit: s.unit,
    mode: s.mode,
    state: s.stateFilter,
    excluded: [...s.excluded],
    tab: s.tab,
  };
}

/**
 * Position of each ring after sorting (0 = smallest), so the panel uses the same
 * ring color as the map while the rings are still being typed out of order.
 */
export function ringRanks(rings: readonly number[]): number[] {
  return rings.map(
    (r, i) => rings.filter((o, j) => o < r || (o === r && j < i)).length,
  );
}
