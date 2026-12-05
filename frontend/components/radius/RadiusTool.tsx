"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { PanelLayout } from "@/components/ui/PanelLayout";
import { Toast, useToast } from "@/components/ui/Toast";
import { resolveCenter } from "@/lib/centers";
import { copyText } from "@/lib/clipboard";
import { NEAR_ME_EVENT, type NearMeDetail } from "@/lib/events";
import type { LatLng } from "@/lib/geo";
import { getCurrentPoint } from "@/lib/geolocation";
import { stateFilterOptions } from "@/lib/search-view";
import { initialToolState, toShareState, toolReducer } from "@/lib/tool-state";
import { computeTotals, formatCount } from "@/lib/totals";
import { decodeShareState, encodeShareState } from "@/lib/url-state";
import { ResultTotals } from "./ResultTotals";
import { ToolPanel } from "./ToolPanel";
import { ToolResults } from "./ToolResults";
import { useExports } from "./useExports";
import { useZipSearch } from "./useZipSearch";
import { ZipMap, type ZipMapHandle } from "./ZipMap";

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
  const search = useZipSearch(s);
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

  const toolRef = useRef<HTMLElement>(null);
  /**
   * Use the browser location as the center (only after a click). With `miles`
   * (near-me buttons) the radius is set and the page scrolls to the results;
   * on failure the message says what to do and the center field gets focus.
   */
  const locateMe = useCallback(
    async (miles?: number) => {
      try {
        const point = await getCurrentPoint();
        if (miles !== undefined) dispatch({ type: "setRadius", miles });
        place(point);
        showToast("Using your location (it stays in your browser)");
        if (miles !== undefined) {
          // The results, or the tool if the results panel is closed.
          const results = toolRef.current?.querySelector(".results");
          (results?.checkVisibility()
            ? results
            : toolRef.current
          )?.scrollIntoView({
            block: "start",
          });
        }
      } catch (e) {
        showToast((e as Error).message);
        toolRef.current
          ?.querySelector<HTMLInputElement>(".panel input.input")
          ?.focus();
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
    window.history.replaceState(null, "", encodeShareState(toShareState(s)));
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
  const makePng = useCallback(async (summary: string) => {
    const svg = mapRef.current?.getSvg();
    if (!svg) throw new Error("map not ready");
    const { mapToPng } = await import("@/lib/map-png");
    return mapToPng(svg, summary);
  }, []);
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
        <ZipMap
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
