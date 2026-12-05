"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { Toast, useToast } from "@/components/ui/Toast";
import { resolveCenter } from "@/lib/centers";
import { copyText } from "@/lib/clipboard";
import { getCurrentPoint } from "@/lib/geolocation";
import type { LatLng } from "@/lib/geo";
import { DEFAULT_CENTER_QUERY } from "@/lib/site";
import {
  initialToolState,
  toShareState,
  toolReducer,
  type ToolState,
} from "@/lib/tool-state";
import { computeTotals } from "@/lib/totals";
import { decodeShareState, encodeShareState } from "@/lib/url-state";
import { NEAR_ME_EVENT, type NearMeDetail } from "@/lib/events";
import { ResultTotals } from "./ResultTotals";
import { ToolPanel } from "./ToolPanel";
import { ToolResults } from "./ToolResults";
import { useZipSearch } from "./useZipSearch";
import { ZipMap } from "./ZipMap";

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
  const [focus, setFocus] = useState<{ zip: string; n: number } | null>(null);
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const { message: toastMessage, show: showToast } = useToast();
  const search = useZipSearch(s);
  const lastQuery = useRef(new Map<number, string>());

  /** Look up a center field once per new text; empty fields only error on submit. */
  const commit = useCallback(
    async (id: number, raw: string, submit = false) => {
      const q = raw.trim();
      if (lastQuery.current.get(id) === q && !submit) return;
      lastQuery.current.set(id, q);
      if (q === "" && !submit)
        return dispatch({ type: "resolved", id, point: null, error: null });
      const r = await resolveCenter(q);
      if (lastQuery.current.get(id) !== q) return; // the user typed something newer
      dispatch({
        type: "resolved",
        id,
        point: r.ok ? r.point : null,
        error: r.ok ? null : r.message,
      });
    },
    [],
  );

  const restoreFromHash = useCallback(() => {
    const share = decodeShareState(window.location.hash);
    const queries = share?.centers?.length
      ? share.centers
      : [DEFAULT_CENTER_QUERY];
    if (share) dispatch({ type: "restore", share });
    lastQuery.current.clear();
    queries.forEach((q, id) => commit(id, q));
  }, [commit]);

  useEffect(() => {
    restoreFromHash();
    const onHash = () =>
      decodeShareState(window.location.hash) && restoreFromHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [restoreFromHash]);

  const place = useCallback((point: LatLng, state: ToolState) => {
    const target =
      state.centers.find((c) => c.query.trim() === "") ??
      state.centers[state.centers.length - 1];
    lastQuery.current.set(target.id, pointQuery(point));
    dispatch({ type: "placeCenter", point, query: pointQuery(point) });
  }, []);

  const stateRef = useRef(s);
  useEffect(() => {
    stateRef.current = s;
  }, [s]);

  const locateMe = useCallback(async () => {
    try {
      place(await getCurrentPoint(), stateRef.current);
      showToast("Using your location (it stays in your browser)");
    } catch (e) {
      showToast((e as Error).message);
    }
  }, [place, showToast]);

  // "Near me" buttons further down the page.
  useEffect(() => {
    const onNear = (e: Event) => {
      dispatch({
        type: "setRadius",
        miles: (e as CustomEvent<NearMeDetail>).detail.miles,
      });
      locateMe();
    };
    window.addEventListener(NEAR_ME_EVENT, onNear);
    return () => window.removeEventListener(NEAR_ME_EVENT, onNear);
  }, [locateMe]);

  const share = async () => {
    window.history.replaceState(null, "", encodeShareState(toShareState(s)));
    const ok = await copyText(window.location.href);
    showToast(ok ? "Share link copied" : "Copy the link from the address bar");
  };

  const included = useMemo(
    () => search.hits.filter((h) => !s.excluded.has(h.zip.zip)),
    [search.hits, s.excluded],
  );
  const totals = useMemo(() => computeTotals(included), [included]);
  const stateOptions = useMemo(() => {
    const codes = [
      ...new Set(search.allHits.map((h) => h.zip.state.toLowerCase())),
    ];
    if (s.stateFilter && !codes.includes(s.stateFilter))
      codes.push(s.stateFilter);
    return codes
      .sort()
      .map((c): [string, string] => [c, stateNames[c] ?? c.toUpperCase()]);
  }, [search.allHits, s.stateFilter, stateNames]);
  const colors = search.points.length > 1 ? search.centerColors : null;

  return (
    <section className="card tool" id="tool" aria-labelledby="tool-title">
      <h2 id="tool-title" className="sr-only">
        ZIP code radius tool
      </h2>
      <ToolPanel
        s={s}
        dispatch={dispatch}
        points={search.points}
        stateOptions={stateOptions}
        onCommit={commit}
        onMyLocation={locateMe}
      />
      <ResultTotals totals={totals} acsLabel={acsLabel} />
      <ZipMap
        search={search}
        excluded={s.excluded}
        unit={s.unit}
        rings={[...s.rings].sort((a, b) => a - b)}
        picking={picking}
        focus={focus}
        hoverZip={hoverZip}
        onToggleZip={(zip) =>
          dispatch({
            type: "setExcluded",
            zips: [zip],
            excluded: !s.excluded.has(zip),
          })
        }
        onPick={(point) => place(point, s)}
        onPickMode={setPicking}
      />
      <ToolResults
        hits={search.hits}
        tab={s.tab}
        excluded={s.excluded}
        unit={s.unit}
        colors={colors}
        status={search.status}
        message={search.message}
        loadingShapes={s.mode !== "center"}
        includedCount={included.length}
        dispatch={dispatch}
        onShowZip={(zip) => setFocus((f) => ({ zip, n: (f?.n ?? 0) + 1 }))}
        onHover={setHoverZip}
        onShare={share}
      />
      <Toast message={toastMessage} />
    </section>
  );
}
