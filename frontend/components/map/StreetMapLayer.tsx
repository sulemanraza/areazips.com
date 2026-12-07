"use client";

import {
  lazy,
  Suspense,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { focusBox } from "@/lib/map/map-scene";
import { type Camera, type MapView } from "@/lib/map/map-view";
import { FOCUS_ROOM, homeRoom } from "@/lib/map/map-fit";
import { FOCUS_MARGIN_MI } from "@/lib/site";
import { streetMapData } from "@/lib/map/street-map-data";
import type { MapHandle } from "./mapHandle";
import type { StreetHandle } from "./StreetMap";
import type { MapLayerProps } from "./SvgMap";
import { useDetailShapes } from "./useDetailShapes";

// MapLibre is only downloaded the first time this component renders.
const StreetMap = lazy(() => import("./StreetMap"));

type Props = MapLayerProps & {
  ref?: Ref<MapHandle>;
  /** Camera to open at (the SVG map's view when switching). */
  camera: Camera | null;
};

/**
 * The street map over the SVG map: data from the scene, detailed shapes when
 * zoomed in, MapLibre loaded on demand. Implements the same MapHandle as the SVG map.
 */
export function StreetMapLayer({ ref, scene, off, onView, ...p }: Props) {
  const [view, setView] = useState<MapView | null>(null);
  // Zoomed in: detailed shapes where loaded, light shapes for the rest.
  // Same rule as the SVG map: no base shapes → no detail either.
  const detail = useDetailShapes(scene.shapes ? view : null, scene.shapes);
  const shapesInUse = detail.shapes;
  const street = useRef<StreetHandle>(null);
  const data = useMemo(
    () => streetMapData(scene, shapesInUse, off),
    [scene, shapesInUse, off],
  );

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => street.current?.zoomBy(factor),
      fitHome: (smooth = true) =>
        street.current?.fit(scene.home, smooth, homeRoom(scene.homePadding)),
      showZip(zip, withZips = []) {
        const box = focusBox(
          scene,
          zip,
          withZips,
          shapesInUse,
          FOCUS_MARGIN_MI,
        );
        if (box) street.current?.fit(box, true, FOCUS_ROOM);
      },
      getCamera: () => street.current?.getCamera() ?? null,
      setCamera: (cam) => street.current?.setCamera(cam),
    }),
    [scene, shapesInUse],
  );

  return (
    <Suspense
      fallback={
        <div className="street-map" data-status="loading">
          <p className="street-loading">Loading street map…</p>
        </div>
      }
    >
      <StreetMap
        ref={street}
        data={data}
        home={scene.home}
        homeKey={scene.homeKey}
        homeRoom={homeRoom(scene.homePadding)}
        origin={scene.origin}
        onView={(v) => {
          setView(v);
          onView(v);
        }}
        view={view}
        detailFiles={detail.files}
        {...p}
      />
    </Suspense>
  );
}
