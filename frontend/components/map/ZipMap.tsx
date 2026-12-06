"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { useFullscreen, whenSizeSettles } from "@/components/ui/useFullscreen";
import { roundPoint, type LatLng } from "@/lib/search/geo";
import {
  sceneZipIndex,
  type MapScene,
  type SceneZip,
} from "@/lib/map/map-scene";
import type { Camera, MapView } from "@/lib/map/map-view";
import type { MapEvents, MapHandle } from "./mapHandle";
import { MapControls } from "./MapControls";
import { useRefitOnResize } from "./useRefitOnResize";
import { takePicture, type MapPicture } from "./mapPicture";
import { MapTooltip, type MapTooltipHandle } from "./MapTooltip";
import { StreetMapLayer } from "./StreetMapLayer";
import { StreetToggle } from "./StreetToggle";
import { SvgMap, type SvgMapHandle } from "./SvgMap";

/** What the tables and panels may ask the map to do. */
export type ZipMapHandle = {
  /** Zoom to one ZIP (and these other ZIPs, e.g. its neighbors). */
  showZip: (zip: string, withZips?: readonly string[]) => void;
  /**
   * The SVG for the PNG export, showing what the user sees now (with the
   * street map on, the SVG map first moves to its camera). `fitAll` (bulk
   * results): every result fitted and labelled. Call `done` once the picture
   * is made: the map goes back to the user's view.
   */
  getPicture: (opts: { fitAll: boolean }) => Promise<MapPicture | null>;
};

/** "Move center" mode of the radius tool: the next click places a center. */
export type PickMode = {
  on: boolean;
  onPick: (point: LatLng) => void;
  onMode: (on: boolean) => void;
};

type Props = {
  ref?: Ref<ZipMapHandle>;
  scene: MapScene;
  /** ZIPs drawn grey (removed, or outside the searched group). */
  off: ReadonlySet<string>;
  /** ZIP with the yellow outline (picked on the ZIP map), or null. */
  selected?: string | null;
  /** ZIP under the mouse in a table or on the map (shared, so both highlight it). */
  hoverZip: string | null;
  onHoverZip: (zip: string | null) => void;
  onTapZip: (zip: string) => void;
  /** Click on the map outside any ZIP (e.g. a state). */
  onTapPoint?: (point: LatLng) => void;
  /** Esc in the map or the fit button: besides fitting, e.g. clear a selection. */
  onReset?: () => void;
  /** The view moved (zoom + visible box), from whichever map is shown. */
  onView?: (view: MapView) => void;
  /** Hover card text of a ZIP. */
  tooltip: (zip: SceneZip) => ReactNode;
  /** Bulk distance: line (table line number) under the mouse in the table or on the map. */
  hoverLine?: number | null;
  onHoverLine?: (n: number | null) => void;
  /** Hover card text of a numbered line marker. */
  lineTooltip?: (n: number) => ReactNode;
  /** Map key over the map (MapLegend). */
  legend: ReactNode;
  /** Hint at the bottom left, e.g. "Click a ZIP to see its details". */
  note: string;
  /** Screen reader name of the map. */
  label: string;
  /** Name of the fit button. */
  fitLabel?: string;
  /** Radius tool only: the "move center" button. */
  pick?: PickMode;
  /** Changes when the layout around the map changes (panels): the map refits. */
  layoutKey?: string;
};

/**
 * Clicks and drags on the map's buttons and key belong to them only: never a
 * map click (select / exclude / pick a point) or the start of a map drag.
 */
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
const KEEP_FROM_MAP = {
  onPointerDown: stop,
  onPointerUp: stop,
  onClick: stop,
  onDoubleClick: stop,
  onWheel: stop,
};

const NO_PICK: PickMode = { on: false, onPick: () => {}, onMode: () => {} };
const IGNORE = () => {};

/**
 * The map area: SVG map (default) or street map, with ONE set of buttons, tooltip,
 * hover, click, Esc and full screen for both (they only differ behind MapHandle).
 * Tool-neutral: the owner gives the scene, texts, key and click handling.
 */
export function ZipMap({ ref, ...p }: Props) {
  const { scene } = p;
  const pick = p.pick ?? NO_PICK;
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<MapTooltipHandle>(null);
  const svgMap = useRef<SvgMapHandle>(null);
  const streetMap = useRef<MapHandle>(null);
  // Last ZIP a table asked to show: keeps its outline after the zoom, until
  // the view is reset, a new scene arrives (a new search starts clean) or the
  // ZIP is no longer a result (mode / ring change: gone or greyed out).
  const [shown, setShown] = useState<{ zip: string; of: string } | null>(null);
  const byZip = useMemo(() => sceneZipIndex(scene), [scene]);
  const shownZip =
    shown?.of === scene.homeKey && byZip.has(shown.zip) && !p.off.has(shown.zip)
      ? shown.zip
      : null;
  // Street map (MapLibre) is off until the user asks for it. It opens at the
  // SVG map's camera, and the SVG map takes the street map's camera back.
  const [street, setStreet] = useState(false);
  // PNG of a bulk result: every result labelled while the picture is made.
  const [picture, setPicture] = useState(false);
  const [streetStart, setStreetStart] = useState<Camera | null>(null);
  const full = useFullscreen(boxRef);
  const active = useCallback(
    () => (street ? streetMap.current : svgMap.current),
    [street],
  );

  const { onHoverZip, onTapZip, tooltip, lineTooltip } = p;
  const onTapPoint = p.onTapPoint ?? IGNORE;
  const onViewProp = p.onView ?? IGNORE;
  // Resized while showing the whole home area: fit it to the new size.
  const keepView = useRefitOnResize(boxRef, scene.home, () =>
    active()?.fitHome(false),
  );
  const onView = useCallback(
    (v: MapView) => {
      keepView(v);
      onViewProp(v);
    },
    [keepView, onViewProp],
  );
  const onHoverLine = p.onHoverLine ?? IGNORE;
  // Line marker under the mouse: its card wins over the ZIP card below it.
  const lineOn = useRef<number | null>(null);
  const events = useMemo<MapEvents>(
    () => ({
      onHover(zip, x, y) {
        const hit = zip ? byZip.get(zip) : undefined;
        if (lineOn.current === null) {
          if (hit) tipRef.current?.show(tooltip(hit), x, y);
          else tipRef.current?.hide();
        }
        onHoverZip(hit ? hit.zip.zip : null);
      },
      onHoverLine(n, x, y) {
        const was = lineOn.current;
        lineOn.current = n;
        if (n !== null && lineTooltip)
          tipRef.current?.show(lineTooltip(n), x, y);
        else if (was !== null) tipRef.current?.hide();
        if (n !== was) onHoverLine(n);
      },
      onTapZip(zip) {
        if (byZip.has(zip)) onTapZip(zip);
      },
      onTapPoint(point) {
        if (!pick.on) return onTapPoint(point);
        pick.onPick(roundPoint(point));
        pick.onMode(false);
      },
      onView,
    }),
    [
      byZip,
      onHoverZip,
      onHoverLine,
      onTapZip,
      tooltip,
      lineTooltip,
      onTapPoint,
      onView,
      pick,
    ],
  );

  useImperativeHandle(
    ref,
    () => ({
      showZip(zip, withZips) {
        setShown({ zip, of: scene.homeKey });
        active()?.showZip(zip, withZips);
      },
      getPicture: ({ fitAll }) =>
        takePicture({
          svgMap: svgMap.current,
          streetCamera: street
            ? (streetMap.current?.getCamera() ?? null)
            : null,
          fitAll,
          setPicture,
          mapBox: boxRef.current,
        }),
    }),
    [active, scene.homeKey, street],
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

  const { onReset } = p;
  const { onMode } = pick;
  /** Fit button: show what is in focus; the selection stays. */
  const fitView = useCallback(() => {
    setShown(null);
    onMode(false);
    tipRef.current?.hide();
    active()?.fitHome();
  }, [onMode, active]);
  /** Esc in the map: like fit, and also clear the selection. */
  const resetView = useCallback(() => {
    onReset?.();
    fitView();
  }, [onReset, fitView]);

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

  useMapEscape(boxRef, pick.on, resetView);

  const shared = {
    scene,
    off: p.off,
    hl: p.hoverZip ?? shownZip,
    selected: p.selected ?? null,
    hlLine: p.hoverLine ?? null,
    picture,
    picking: pick.on,
    label: p.label,
    ...events,
  };
  const note = pick.on
    ? "Click the map to place the center"
    : scene.pointsOnly && !street
      ? "Many ZIPs: shown as points"
      : p.note;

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
      <div className="ov-layer" {...KEEP_FROM_MAP}>
        <MapControls
          pick={p.pick ? { on: pick.on, onMode: pick.onMode } : null}
          onZoom={(f) => active()?.zoomBy(f)}
          onFit={fitView}
          fitLabel={p.fitLabel ?? "Fit map to results"}
          fullscreen={full}
        />
      </div>
      <p className="ov ov-bl mapnote">{note}</p>
      <div className="ov-layer" {...KEEP_FROM_MAP}>
        {p.legend}
        <StreetToggle on={street} onChange={switchMap} />
      </div>
      <MapTooltip ref={tipRef} />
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
