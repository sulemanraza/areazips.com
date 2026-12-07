"use client";

import { useMemo } from "react";
import {
  PO_LEGEND_ITEM,
  swatch,
  type LegendItem,
} from "@/components/map/MapLegend";
import { useStateOutlines } from "@/components/map/useStateOutlines";
import { locationScene, type LocCounty } from "@/lib/map/location-scene";
import { NO_ZIP_SET } from "@/lib/map/map-scene";
import {
  describeFilter,
  filterRows,
  isFiltered,
  rowTotals,
  sortRows,
} from "@/lib/search/location-list";
import { formatCount } from "@/lib/search/totals";
import { LEGEND_MAX } from "@/lib/site";
import type { LocationToolData } from "./types";
import type { LocationData } from "./useLocationData";
import type { LocationTool } from "./useLocationTool";

/** Map key: up to LEGEND_MAX counties by name, else what the colors mean. */
function legendOf(counties: readonly LocCounty[], filtered: boolean) {
  const many = counties.length > LEGEND_MAX;
  const items: LegendItem[] = many
    ? [swatch(counties[0].paint, `${formatCount(counties.length)} counties`)]
    : counties.map((c) => swatch(c.paint, c.name));
  if (filtered) items.push(swatch("off", "Not in the list"));
  items.push(PO_LEGEND_ITEM);
  return {
    items,
    note: many ? "Touching counties differ in color." : undefined,
  };
}

/**
 * What the tool shows for the current filters: the list (filtered, sorted),
 * its totals, and the map (scene, ZIPs greyed out, key).
 */
export function useLocationView(
  d: LocationToolData,
  t: LocationTool,
  data: LocationData,
  mapInView: boolean,
) {
  const all = data.rows ?? d.firstRows;
  const filtered = isFiltered(t.filter);
  const shown = useMemo(
    () => (filtered ? filterRows(all, t.filter) : all),
    [all, filtered, t.filter],
  );
  const rows = useMemo(() => sortRows(shown, ...t.sort), [shown, t.sort]);
  // Until the full list is loaded: the page's own totals (same numbers), or
  // null while a filter (e.g. from a link) is on – the figures are not known yet.
  const totals = useMemo(
    () => (data.rows ? rowTotals(shown) : filtered ? null : d.totals),
    [data.rows, shown, filtered, d.totals],
  );
  const { scene: located, counties } = useMemo(
    () =>
      locationScene({
        members: data.members ?? [],
        context: data.context,
        shapes: data.shapes,
        neighbors: data.neighbors,
        pin: d.center ? { ...d.center, label: d.center.pin } : null,
      }),
    [data.members, data.context, data.shapes, data.neighbors, d.center],
  );
  const scene = useStateOutlines(located, mapInView);
  const off = useMemo(() => {
    if (!filtered || !data.members) return NO_ZIP_SET;
    const keep = new Set(shown.map((r) => r.zip));
    return new Set(
      data.members.filter((z) => !keep.has(z.zip)).map((z) => z.zip),
    );
  }, [filtered, shown, data.members]);
  const legend = useMemo(
    () => legendOf(counties, filtered),
    [counties, filtered],
  );
  const county = d.countyOptions.find((c) => c.fips === t.filter.county);
  const { q, type, county: fips } = t.filter;
  return {
    shown,
    rows,
    listKey: `${q}|${type}|${fips}|${t.sort.join(" ")}`,
    totals,
    filtered,
    scene,
    off,
    legend: legend.items,
    legendNote: legend.note,
    filterText: describeFilter(t.filter, county?.label ?? null),
  };
}
