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
  boxOfZips,
  focusBox,
  NO_OUTLINES,
  NO_PINS,
  NO_RECORDS,
  NO_RINGS,
  NO_ZIPS,
  type MapScene,
} from "@/lib/map/map-scene";
import { US_BOX } from "@/lib/map/map-view";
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
  acsLabel: string,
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
      items: [swatch("state", "Click a state to load its ZIPs")],
    };
  }
  const items: LegendItem[] = [];
  let title = "ZIP areas (2020 ZCTA)";
  let note: string | undefined;
  if (scale.mode === "plain") items.push(swatch(PLAIN_PAINT, "ZIP area"));
  if (scale.mode === "county") {
    title = "County";
    note = "Each color is one county; counties that touch differ.";
  }
  if (scale.mode === "population" || scale.mode === "land") {
    const pop = scale.mode === "population";
    title = pop ? `Population (${acsLabel})` : "Land area (sq mi)";
    const rows = quantileLegend(
      scale.breaks,
      pop ? formatCount : (n) => n.toFixed(1),
      pop ? 1 : 0.1,
    );
    items.push(...rows.map((r) => swatch(r.paint, r.label)));
    items.push(swatch(NO_DATA_PAINT, pop ? "No estimate" : "No data"));
    note = "Five groups with about the same number of ZIPs.";
  }
  if (group) items.push(swatch("off", `Outside ${group}`));
  if (opts.po)
    items.push({
      cls: "po",
      label: "PO Box / unique (point)",
      shape: "square",
    });
  return { title, items, note };
}

/** The ZIP code map's scene, grey set and map key, from the data and the tool state. */
export function useMapScene(
  data: MapToolData,
  tool: MapTool,
  opts: MapOptions,
  acsLabel: string,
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
  const origin = useMemo(() => {
    if (!stateInfo) return MAP_FALLBACK_CENTER;
    const [w, s, e, n] = stateInfo.bbox;
    return { lat: (s + n) / 2, lng: (w + e) / 2 };
  }, [stateInfo]);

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
      outlines,
      labels: opts.labels,
      home: US_BOX,
      homeKey: "",
    };
    const neighborsOf = (zip: string) => neighbors?.get(zip) ?? [];
    let home: LngLatBox | null = null;
    const f = tool.focus;
    if (f.kind === "us") home = US_BOX;
    else if (f.kind === "state") home = stateInfo?.bbox ?? null;
    else if (data.status === "ready" && f.kind === "zip")
      home = focusBox(base, f.zip, neighborsOf(f.zip), shapes, FOCUS_MARGIN_MI);
    else if (data.status === "ready" && tool.group)
      home = boxOfZips(tool.group.zips, shapes);
    // Fit only once the target is known (data loaded), once per request.
    return home ? { ...base, home, homeKey: String(tool.seq) } : base;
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
    stateInfo,
    data.status,
  ]);

  const off = useMemo(() => {
    if (!tool.group || !zips) return NO_OFF;
    const inGroup = new Set(tool.group.zips.map((z) => z.zip));
    return new Set(zips.filter((z) => !inGroup.has(z.zip)).map((z) => z.zip));
  }, [tool.group, zips]);

  const legend = useMemo(
    () => legendOf(scale, acsLabel, opts, tool.group?.name ?? null),
    [scale, acsLabel, opts, tool.group],
  );
  return { scene, off, legend };
}
