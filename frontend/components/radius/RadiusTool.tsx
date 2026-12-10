"use client";

import { renderMapPng } from "@/components/ui/exportHandlers";
import { useInView } from "@/components/ui/useInView";
import type { PngOptions } from "@/lib/map/png-layout";
import { replaceUrl } from "@/lib/ui/replace-url";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  PanelLayout,
  type PanelLayoutHandle,
} from "@/components/layout/PanelLayout";
import { Toast, useToast } from "@/components/ui/Toast";
import { resolveCenter } from "@/lib/search/centers";
import { copyText } from "@/lib/exports/clipboard";
import { NEAR_ME_EVENT, type NearMeDetail } from "@/lib/ui/events";
import type { LatLng } from "@/lib/search/geo";
import { getCurrentPoint } from "@/lib/search/geolocation";
import { track } from "@/lib/analytics/track";
import { useTrackChange } from "@/components/ui/useTrackChange";
import { stateFilterOptions } from "@/lib/search/search-view";
import {
  initialToolState,
  toShareState,
  toolReducer,
} from "@/lib/search/tool-state";
import { computeTotals, formatCount } from "@/lib/search/totals";
import { decodeShareState, encodeShareState } from "@/lib/search/url-state";
import { ResultTotals } from "./ResultTotals";
import { ToolPanel } from "./ToolPanel";
import { ToolResults } from "./ToolResults";
import { useExports } from "./useExports";
import { useZipSearch } from "./useZipSearch";
import type { ZipMapHandle } from "@/components/map/ZipMap";
import { RadiusMap } from "./RadiusMap";

type Props = {
  /** e.g. "ACS 5-year 2020–2024". */
  acsLabel: string;
  /** Lowercase state code → name, for the state filter. */
  stateNames: Readonly<Record<string, string>>;
};

const pointQuery = (p: LatLng) => `${p.lat}, ${p.lng}`;

/** The home page radius tool: panel | totals + map | results. */
export function RadiusTool({ acsLabel, stateNames }: Props) {
  const [s, dispatch] = useReducer(toolReducer, undefined, initialToolState);
  const [picking, setPicking] = useState(false);
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const { message: toastMessage, show: showToast } = useToast();
  const toolRef = useRef<HTMLElement>(null);
  // Map shapes (≈ 200 KB gzip per state) only once the map is near the screen.
  const mapInView = useInView(toolRef, ".mapbox");
  const search = useZipSearch(s, mapInView);
  // Analytics: the search key stays in the browser; only counts are sent.
  useTrackChange(
    JSON.stringify([
      s.mode,
      search.centers.map((c) => c.point),
      s.rings,
      s.unit,
    ]),
    search.status === "ready",
    () =>
      track("tool_search", {
        tool: "radius",
        mode: s.mode,
        rings: search.rings.length,
        centers: search.centers.length,
      }),
  );
  const mapRef = useRef<ZipMapHandle>(null);
  const showZip = useCallback(
    (zip: string) => mapRef.current?.showZip(zip),
    [],
  );

  // Look up every field whose text is waiting, once per text (the reducer drops stale answers).
  const inFlight = useRef(new Set<string>());
  useEffect(() => {
    for (const c of s.centers) {
      if (c.pending === null) continue;
      const query = c.pending;
      const key = `${c.id}|${query}`;
      if (inFlight.current.has(key)) continue;
      inFlight.current.add(key);
      resolveCenter(query).then((r) => {
        inFlight.current.delete(key);
        dispatch({
          type: "resolved",
          id: c.id,
          query,
          point: r.ok ? r.point : null,
          error: r.ok ? null : r.message,
          choices: r.ok ? null : (r.choices ?? null),
        });
      });
    }
  }, [s.centers]);

  // A share link in the URL (on load and when the hash changes) replaces the settings;
  // without one, the example center is looked up.
  useEffect(() => {
    const share = decodeShareState(window.location.hash);
    if (share) dispatch({ type: "restore", share });
    else dispatch({ type: "commit", id: 0 });
    const restore = () => {
      const next = decodeShareState(window.location.hash);
      if (next) dispatch({ type: "restore", share: next });
    };
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);

  const place = useCallback((point: LatLng) => {
    dispatch({ type: "placeCenter", point, query: pointQuery(point) });
  }, []);

  const panelsRef = useRef<PanelLayoutHandle>(null);
  /**
   * Use the browser location as the center (only after a click). With `miles`
   * (near-me buttons) the radius is set and the page scrolls to the results;
   * on failure the message says what to do and the center field gets focus.
   */
  const locateMe = useCallback(
    async (miles?: number) => {
      let point: LatLng;
      try {
        point = await getCurrentPoint();
        track("near_me", { result: "granted" });
      } catch (e) {
        track("near_me", { result: "denied" });
        showToast((e as Error).message);
        // The center field may sit in a closed controls panel: open it first.
        panelsRef.current?.show("left");
        toolRef.current
          ?.querySelector<HTMLInputElement>(".panel input.input")
          ?.focus({ preventScroll: true });
        return;
      }
      if (miles !== undefined) dispatch({ type: "setRadius", miles });
      place(point);
      showToast("Using your location (it stays in your browser)");
      if (miles !== undefined) {
        // The results, or the tool if the results panel is closed (hidden =
        // no layout boxes; works in browsers without checkVisibility()).
        const results = toolRef.current?.querySelector(".results");
        (results?.getClientRects().length
          ? results
          : toolRef.current
        )?.scrollIntoView({
          block: "start",
        });
      }
    },
    [place, showToast],
  );

  // "Near me" buttons in the hero and further down the page.
  useEffect(() => {
    const onNear = (e: Event) => {
      locateMe((e as CustomEvent<NearMeDetail>).detail.miles);
    };
    window.addEventListener(NEAR_ME_EVENT, onNear);
    return () => window.removeEventListener(NEAR_ME_EVENT, onNear);
  }, [locateMe]);

  const share = async () => {
    replaceUrl(encodeShareState(toShareState(s)));
    const ok = await copyText(window.location.href);
    showToast(ok ? "Share link copied" : "Copy the link from the address bar");
  };

  const toggleZip = useCallback(
    (zip: string, excluded: boolean) =>
      dispatch({ type: "setExcluded", zips: [zip], excluded }),
    [],
  );
  const included = useMemo(
    () => search.hits.filter((h) => !s.excluded.has(h.zip.zip)),
    [search.hits, s.excluded],
  );
  const totals = useMemo(() => computeTotals(included), [included]);
  const exportCtx = useMemo(
    () => ({
      centers: search.centers.map((c) => c.label),
      rings: search.rings.map((r) => r.value),
      unit: s.unit,
      mode: s.mode,
      acsLabel,
    }),
    [search.centers, search.rings, s.unit, s.mode, acsLabel],
  );
  const makePng = useCallback(
    (summary: string, options: PngOptions) =>
      renderMapPng(mapRef, options, {
        summary,
        // The QR code opens this search (same link as "Share link").
        shareUrl: new URL(
          encodeShareState(toShareState(s)),
          window.location.href,
        ).href,
        fitAll: false,
      }),
    [s],
  );
  const exports = useExports({
    area: search.area,
    po: search.po,
    tab: s.tab,
    excluded: s.excluded,
    shapes: search.shapes,
    ctx: exportCtx,
    stateName: (code) => stateNames[code.toLowerCase()] ?? code,
    makePng,
    toast: showToast,
  });
  const stateOptions = useMemo(
    () => stateFilterOptions(search.allHits, s.stateFilter, stateNames),
    [search.allHits, s.stateFilter, stateNames],
  );

  return (
    <PanelLayout
      id="tool"
      className="card tool"
      sectionRef={toolRef}
      panelsRef={panelsRef}
      labelledBy="tool-title"
      heading={
        <h2 id="tool-title" className="sr-only">
          ZIP code radius tool
        </h2>
      }
      names={{ left: "controls", right: "results" }}
      summary={{ right: `${formatCount(included.length)} ZIPs` }}
      left={
        <ToolPanel
          s={s}
          dispatch={dispatch}
          search={search}
          stateOptions={stateOptions}
          onMyLocation={() => locateMe()}
        />
      }
      top={<ResultTotals totals={totals} acsLabel={acsLabel} />}
      center={(layoutKey) => (
        <RadiusMap
          ref={mapRef}
          search={search}
          excluded={s.excluded}
          unit={s.unit}
          picking={picking}
          hoverZip={hoverZip}
          onHoverZip={setHoverZip}
          onToggleZip={toggleZip}
          onPick={place}
          onPickMode={setPicking}
          layoutKey={layoutKey}
        />
      )}
      right={
        <ToolResults
          search={search}
          tab={s.tab}
          excluded={s.excluded}
          unit={s.unit}
          loadingShapes={s.mode !== "center"}
          includedCount={included.length}
          dispatch={dispatch}
          onShowZip={showZip}
          hoverZip={hoverZip}
          onHover={setHoverZip}
          onShare={share}
          exports={exports}
        />
      }
    >
      <Toast message={toastMessage} />
    </PanelLayout>
  );
}
