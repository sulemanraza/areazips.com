"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { useFullscreen, whenSizeSettles } from "@/components/ui/useFullscreen";
import { roundPoint, type LatLng, type Unit } from "@/lib/search/geo";
import type { Camera } from "@/lib/map/map-view";
import { MAP_SHAPE_LIMIT } from "@/lib/site";
import type { MapEvents, MapHandle } from "./mapHandle";
import { MapControls } from "./MapControls";
import { MapLegend } from "./MapLegend";
import { MapTooltip, type MapTooltipHandle } from "./MapTooltip";
import { StreetMapLayer } from "./StreetMapLayer";
import { StreetToggle } from "./StreetToggle";
import { SvgMap, type SvgMapHandle } from "./SvgMap";
import type { ZipSearch } from "@/components/radius/useZipSearch";

/** What the results table may ask the map to do. */
export type ZipMapHandle = {
  showZip: (zip: string) => void;
  /**
   * The SVG for the PNG export, showing what the user sees now: with the
   * street map on, the SVG map first moves to the street map's camera.
   */
  getPictureSvg: () => Promise<SVGSVGElement | null>;
};

/** Wait for React to draw a state change (two animation frames). */
const nextPaint = () =>
  new Promise<void>((done) =>
    requestAnimationFrame(() => requestAnimationFrame(() => done())),
  );

type Props = {
  ref?: Ref<ZipMapHandle>;
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  unit: Unit;
  picking: boolean;
  /** ZIP under the mouse in the table or on the map (shared, so both highlight it). */
  hoverZip: string | null;
  onHoverZip: (zip: string | null) => void;
  onToggleZip: (zip: string, excluded: boolean) => void;
  onPick: (point: LatLng) => void;
  onPickMode: (on: boolean) => void;
  /** Changes when the layout around the map changes (panels): the map refits. */
  layoutKey?: string;
};

/**
 * The map area: SVG map (default) or street map, with ONE set of buttons, tooltip,
 * hover, click, Esc and full screen for both (they only differ behind MapHandle).
 */
export function ZipMap({ ref, ...p }: Props) {
  const { area, shapes, colors, rings } = p.search;
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<MapTooltipHandle>(null);
  const svgMap = useRef<SvgMapHandle>(null);
  const streetMap = useRef<MapHandle>(null);
  // Last ZIP the table asked to show: keeps its outline after the zoom, until
  // the view is reset or the results change (a new search starts clean).
  const [shown, setShown] = useState<{
    zip: string;
    of: ZipSearch["hits"];
  } | null>(null);
  const shownZip = shown?.of === p.search.hits ? shown.zip : null;
  // Street map (MapLibre) is off until the user asks for it. It opens at the
  // SVG map's camera, and the SVG map takes the street map's camera back.
  const [street, setStreet] = useState(false);
  const [streetStart, setStreetStart] = useState<Camera | null>(null);
  const full = useFullscreen(boxRef);
  const active = useCallback(
    () => (street ? streetMap.current : svgMap.current),
    [street],
  );
  const hits = p.search.hits;
  const byZip = useMemo(() => new Map(hits.map((h) => [h.zip.zip, h])), [hits]);

  const { onHoverZip, onToggleZip, onPick, onPickMode, excluded } = p;
  const events = useMemo<MapEvents>(
    () => ({
      onHover(zip, x, y) {
        const hit = zip ? byZip.get(zip) : undefined;
        if (hit) tipRef.current?.show(hit, x, y);
        else tipRef.current?.hide();
        onHoverZip(hit ? hit.zip.zip : null);
      },
      onTapZip(zip) {
        if (byZip.has(zip)) onToggleZip(zip, !excluded.has(zip));
      },
      onPickPoint(point) {
        onPick(roundPoint(point));
        onPickMode(false);
      },
    }),
    [byZip, onHoverZip, onToggleZip, onPick, onPickMode, excluded],
  );

  useImperativeHandle(
    ref,
    () => ({
      showZip(zip) {
        setShown({ zip, of: hits });
        active()?.showZip(zip);
      },
      async getPictureSvg() {
        const cam = street ? streetMap.current?.getCamera() : null;
        if (cam) {
          svgMap.current?.setCamera(cam);
          await nextPaint();
        }
        return svgMap.current?.getSvg() ?? null;
      },
    }),
    [active, hits, street],
  );

  const switchMap = (on: boolean) => {
    tipRef.current?.hide();
    if (on) {
      setStreetStart(svgMap.current?.getCamera() ?? null);
    } else {
      const cam = streetMap.current?.getCamera();
      if (cam) svgMap.current?.setCamera(cam);
    }
    setStreet(on);
  };

  const resetView = useCallback(() => {
    setShown(null);
    onPickMode(false);
    tipRef.current?.hide();
    active()?.fitHome();
  }, [onPickMode, active]);

  // Panels opened / closed or full screen changed: refit once the size settles.
  // Not when switching maps (the new map keeps the camera): `active` via a ref.
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    return whenSizeSettles(el, () => activeRef.current()?.fitHome(false));
  }, [p.layoutKey, full.on]);

  useMapEscape(boxRef, p.picking, resetView);

  const hl = p.hoverZip ?? shownZip;
  const shared = {
    search: p.search,
    excluded,
    hl,
    picking: p.picking,
    ...events,
  };
  const manyPoints = !!shapes && area.length > MAP_SHAPE_LIMIT && !street;

  return (
    // tabIndex -1: a click on the map focuses it, so Esc can tell the map is in use.
    <div
      ref={boxRef}
      className="mapbox"
      tabIndex={-1}
      data-map={street ? "street" : "svg"}
    >
      <SvgMap ref={svgMap} {...shared} />
      {street ? (
        <StreetMapLayer ref={streetMap} camera={streetStart} {...shared} />
      ) : null}
      <MapControls
        picking={p.picking}
        onZoom={(f) => active()?.zoomBy(f)}
        onFit={resetView}
        onPickMode={onPickMode}
        fullscreen={full}
      />
      <p className="ov ov-bl mapnote">
        {p.picking
          ? "Click the map to place the center"
          : manyPoints
            ? "Many ZIPs: shown as points"
            : "Click a ZIP to remove it or add it back"}
      </p>
      <MapLegend colors={colors} rings={rings} />
      <StreetToggle on={street} onChange={switchMap} />
      <MapTooltip ref={tipRef} unit={p.unit} excluded={excluded} />
    </div>
  );
}

/**
 * Esc belongs to the map only while it is in use (focus inside it, or
 * move-center mode), so Esc in a text field or elsewhere keeps the view.
 */
function useMapEscape(
  boxRef: { current: HTMLElement | null },
  picking: boolean,
  reset: () => void,
) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inMap = boxRef.current?.contains(document.activeElement);
      if (e.key === "Escape" && (inMap || picking)) reset();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [boxRef, picking, reset]);
}
