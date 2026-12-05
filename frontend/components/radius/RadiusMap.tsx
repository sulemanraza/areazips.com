"use client";

import { useCallback, useMemo, type Ref } from "react";
import { MapLegend, type LegendItem } from "@/components/map/MapLegend";
import { ZipMap, type ZipMapHandle } from "@/components/map/ZipMap";
import { radiusScene } from "@/lib/map/radius-scene";
import type { SceneZip } from "@/lib/map/map-scene";
import type { LatLng, Unit } from "@/lib/search/geo";
import { formatCount, formatDistance } from "@/lib/search/totals";
import type { ZipSearch } from "./useZipSearch";

type Props = {
  ref?: Ref<ZipMapHandle>;
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  unit: Unit;
  picking: boolean;
  hoverZip: string | null;
  onHoverZip: (zip: string | null) => void;
  onToggleZip: (zip: string, excluded: boolean) => void;
  onPick: (point: LatLng) => void;
  onPickMode: (on: boolean) => void;
  layoutKey?: string;
};

/** The radius tool's map: the shared ZipMap with the search as its scene. */
export function RadiusMap({ ref, search, excluded, unit, ...p }: Props) {
  const { points, colors, rings, area, po, nearby, shapes, hits } = search;
  const scene = useMemo(
    () => radiusScene({ points, colors, rings, area, po, nearby, shapes }),
    [points, colors, rings, area, po, nearby, shapes],
  );
  const miles = useMemo(
    () => new Map(hits.map((h) => [h.zip.zip, h.miles])),
    [hits],
  );
  const legend = useMemo<LegendItem[]>(
    () => [
      ...(colors
        ? colors.map((c) => ({
            cls: `k${c}`,
            label: `Center ${c + 1}`,
            shape: "dot" as const,
          }))
        : rings.map((ring, i) => ({
            cls: `r${i}`,
            label: `Ring ${i + 1} · ${ring.label}`,
            shape: "dot" as const,
          }))),
      { cls: "po", label: "PO Box / unique", shape: "square" },
    ],
    [colors, rings],
  );
  const { onToggleZip, onPick, onPickMode, picking } = p;
  const tooltip = useCallback(
    ({ zip: z }: SceneZip) => (
      <>
        <b>{z.zip}</b> · {z.city}, {z.state}
        <br />
        {z.type === "po"
          ? "PO Box / unique ZIP (point only)"
          : z.pop === null
            ? "No population estimate"
            : `Pop. est. ${formatCount(z.pop)}`}
        <br />
        {formatDistance(miles.get(z.zip) ?? 0, unit)} {unit} from center
        {excluded.has(z.zip) ? " · excluded" : ""}
      </>
    ),
    [miles, unit, excluded],
  );
  const onTapZip = useCallback(
    (zip: string) => onToggleZip(zip, !excluded.has(zip)),
    [onToggleZip, excluded],
  );
  const pick = useMemo(
    () => ({ on: picking, onPick, onMode: onPickMode }),
    [picking, onPick, onPickMode],
  );
  return (
    <ZipMap
      ref={ref}
      scene={scene}
      off={excluded}
      hoverZip={p.hoverZip}
      onHoverZip={p.onHoverZip}
      onTapZip={onTapZip}
      tooltip={tooltip}
      legend={<MapLegend items={legend} />}
      note="Click a ZIP to remove it or add it back"
      label="Map of the ZIP codes in the search radius. Use the results table to include or exclude ZIP codes."
      pick={pick}
      layoutKey={p.layoutKey}
    />
  );
}
