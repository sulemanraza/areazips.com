"use client";

import { useMemo } from "react";
import type { LegendItem } from "@/components/map/MapLegend";
import {
  makeColorScale,
  paintForZip,
  quantileLegend,
  type ColorMode,
  type ColorScale,
} from "@/lib/map/choropleth";
import { NO_DATA_PAINT, PLAIN_PAINT } from "@/lib/map/map-paint";
import {
  boxOfPolygons,
  boxOfZips,
  focusBox,
  NO_LINES,
  NO_OUTLINES,
  NO_PINS,
  NO_RECORDS,
  NO_RINGS,
  NO_ZIPS,
  type MapScene,
} from "@/lib/map/map-scene";
import { US_BOX, US_VIEW_PADDING } from "@/lib/map/map-view";
import type { LngLatBox } from "@/lib/search/geo";
import { formatCount } from "@/lib/search/totals";
import {
  FOCUS_MARGIN_MI,
  MAP_FALLBACK_CENTER,
  MAP_SHAPE_LIMIT,
} from "@/lib/site";
import type { MapToolData } from "./useMapToolData";
import type { MapTool } from "./useMapTool";

export type MapOptions = { color: ColorMode; labels: boolean; po: boolean };

const NO_OFF: ReadonlySet<string> = new Set();

/** Map key rows for the current colors. */
function legendOf(
  scale: ColorScale | null,
  opts: MapOptions,
  group: string | null,
): { title: string; items: LegendItem[]; note?: string } {
  const swatch = (cls: string, label: string): LegendItem => ({
    cls,
    label,
    shape: "swatch",
  });
  if (!scale) {
    return {
      title: "US states",
      items: [swatch("state", "Click a state to load it")],
    };
  }
  const items: LegendItem[] = [];
  let title = "ZIP areas";
  let note: string | undefined;
  if (scale.mode === "plain") items.push(swatch(PLAIN_PAINT, "ZIP area"));
  if (scale.mode === "county") {
    title = "County";
    note = "Touching counties differ.";
  }
  if (scale.mode === "population" || scale.mode === "land") {
    const pop = scale.mode === "population";
    title = pop ? "Population (ACS est.)" : "Land area (sq mi)";
    const rows = quantileLegend(
      scale.breaks,
      pop ? formatCount : (n) => n.toFixed(1),
      pop ? 1 : 0.1,
    );
    items.push(...rows.map((r) => swatch(r.paint, r.label)));
    items.push(swatch(NO_DATA_PAINT, "No data"));
  }
  if (group) items.push(swatch("off", `Outside ${group}`));
  if (opts.po)
    items.push({
      cls: "po",
      label: "PO Box / unique",
      shape: "square",
    });
  return { title, items, note };
}

/** The ZIP code map's scene, grey set and map key, from the data and the tool state. */
export function useMapScene(
  data: MapToolData,
  tool: MapTool,
  opts: MapOptions,
) {
  const { zips, shapes, neighbors, outline, states } = data;
  const area = useMemo(
    () => zips?.filter((z) => z.type === "area") ?? NO_RECORDS,
    [zips],
  );
  const scale = useMemo(
    () => (zips ? makeColorScale(opts.color, area, neighbors) : null),
    [zips, opts.color, area, neighbors],
  );
  const sceneArea = useMemo(
    () =>
      scale
        ? area.map((z) => ({ zip: z, paint: paintForZip(z, scale), rank: 0 }))
        : NO_ZIPS,
    [area, scale],
  );
  const scenePo = useMemo(
    () =>
      opts.po && zips
        ? zips
            .filter((z) => z.type === "po")
            .map((z) => ({ zip: z, paint: PLAIN_PAINT, rank: 0 }))
        : NO_ZIPS,
    [opts.po, zips],
  );
  const outlines = useMemo(
    () => (outline ? [...outline.values()] : NO_OUTLINES),
    [outline],
  );
  const stateInfo = states?.find((s) => s.code === tool.state) ?? null;
  // The state's real outline (not just its ZIP points), so it fits whole.
  const stateBox = useMemo<LngLatBox | null>(() => {
    const polys = tool.state ? outline?.get(tool.state) : undefined;
    return (polys && boxOfPolygons(polys)) ?? stateInfo?.bbox ?? null;
  }, [tool.state, outline, stateInfo]);
  const origin = useMemo(() => {
    if (!stateBox) return MAP_FALLBACK_CENTER;
    const [w, s, e, n] = stateBox;
    return { lat: (s + n) / 2, lng: (w + e) / 2 };
  }, [stateBox]);

  const scene = useMemo<MapScene>(() => {
    const base = {
      origin,
      area: sceneArea,
      po: scenePo,
      context: NO_RECORDS,
      shapes,
      pointsOnly: sceneArea.length > MAP_SHAPE_LIMIT,
      rings: NO_RINGS,
      pins: NO_PINS,
      lines: NO_LINES,
      outlines,
      labels: opts.labels,
      home: US_BOX,
      homeKey: "",
    };
    const neighborsOf = (zip: string) => neighbors?.get(zip) ?? [];
    const ready = data.status === "ready";
    const f = tool.focus;
    // "Fit" shows what is in focus now: the selected ZIP (and its neighbors),
    // else the searched city / county, else the state, else the US.
    const zip = tool.selected ?? (f.kind === "zip" ? f.zip : null);
    let home: LngLatBox | null;
    if (zip)
      home = ready
        ? focusBox(base, zip, neighborsOf(zip), shapes, FOCUS_MARGIN_MI)
        : null;
    else if (tool.group)
      home = ready ? boxOfZips(tool.group.zips, shapes) : null;
    else if (tool.state) home = stateBox;
    else home = US_BOX;
    // Auto-fit once per request (seq), as soon as the target is known.
    if (!home) return base;
    const usView = home === US_BOX;
    return {
      ...base,
      home,
      homeKey: String(tool.seq),
      ...(usView ? { homePadding: US_VIEW_PADDING } : {}),
    };
  }, [
    origin,
    sceneArea,
    scenePo,
    shapes,
    outlines,
    opts.labels,
    neighbors,
    tool.focus,
    tool.group,
    tool.seq,
    tool.selected,
    tool.state,
    stateBox,
    data.status,
  ]);

  const off = useMemo(() => {
    if (!tool.group || !zips) return NO_OFF;
    const inGroup = new Set(tool.group.zips.map((z) => z.zip));
    return new Set(zips.filter((z) => !inGroup.has(z.zip)).map((z) => z.zip));
  }, [tool.group, zips]);

  const legend = useMemo(
    () => legendOf(scale, opts, tool.group?.name ?? null),
    [scale, opts, tool.group],
  );
  return { scene, off, legend };
}
