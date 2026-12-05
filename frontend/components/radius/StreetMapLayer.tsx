"use client";

import { lazy, Suspense, useMemo, useState } from "react";
import { circleBounds } from "@/lib/geo";
import { streetMapData } from "@/lib/street-map-data";
import type { MapView } from "@/lib/map-view";
import { useDetailShapes } from "./useDetailShapes";
import type { ZipSearch } from "./useZipSearch";

// MapLibre is only downloaded the first time this component renders.
const StreetMap = lazy(() => import("./StreetMap"));

type Props = {
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  onToggleZip: (zip: string, excluded: boolean) => void;
};

/** The street map over the SVG map: data from the search, MapLibre loaded on demand. */
export function StreetMapLayer({ search, excluded, onToggleZip }: Props) {
  const { area, po, shapes, colors, points, rings } = search;
  const [view, setView] = useState<MapView | null>(null);
  const detail = useDetailShapes(view);
  // Zoomed in: detailed shapes where loaded, light shapes for the rest.
  const shapesInUse = useMemo(
    () =>
      detail.shapes?.size
        ? new Map([...(shapes ?? []), ...detail.shapes])
        : shapes,
    [shapes, detail.shapes],
  );
  const data = useMemo(
    () =>
      streetMapData({
        area,
        po,
        shapes: shapesInUse,
        excluded,
        colors,
        points,
        ringsMiles: rings.map((r) => r.miles),
      }),
    [area, po, shapesInUse, excluded, colors, points, rings],
  );
  const bounds = useMemo((): [number, number, number, number] => {
    const outer = rings[rings.length - 1]?.miles ?? 1;
    const boxes = points.map((c) => circleBounds(c, outer));
    if (!boxes.length) return [-125, 24, -66, 50]; // the 48 states
    return [
      Math.min(...boxes.map((b) => b[0])),
      Math.min(...boxes.map((b) => b[1])),
      Math.max(...boxes.map((b) => b[2])),
      Math.max(...boxes.map((b) => b[3])),
    ];
  }, [points, rings]);

  return (
    <Suspense
      fallback={
        <div className="street-map" data-status="loading">
          <p className="street-loading">Loading street map…</p>
        </div>
      }
    >
      <StreetMap
        data={data}
        bounds={bounds}
        onToggleZip={onToggleZip}
        onView={setView}
        detailFiles={detail.files}
      />
    </Suspense>
  );
}
