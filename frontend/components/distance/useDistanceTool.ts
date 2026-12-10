"use client";

import { countLines, linesBucket, track } from "@/lib/analytics/track";
import { replaceUrl } from "@/lib/ui/replace-url";
import { useCallback, useEffect, useRef, useState } from "react";
import { lookupZips } from "@/lib/data/loaders";
import {
  distanceRows,
  parseDistanceLines,
  zipsOfLines,
  type DistanceRow,
} from "@/lib/search/distance-bulk";
import { readBulkHash } from "@/lib/search/bulk-link";
import { resolvePlace, type Place } from "@/lib/search/place";
import { MAX_QUERY_LENGTH, parseQuery } from "@/lib/us/zip-input";
import { DISTANCE_BULK_EXAMPLE, DISTANCE_EXAMPLE } from "@/lib/site";

export type DistanceMode = "single" | "bulk";
type Status = "idle" | "loading" | "ready" | "error";

export type SingleResult = { from: Place; to: Place } | null;
export type BulkResult = {
  rows: DistanceRow[];
  truncated: boolean;
  /** Counts bulk runs: the map fits each new list once. */
  run: number;
} | null;

/** Keep ?from=&to= and #bulk in the address bar (no new history entry). */
function writeUrl(mode: DistanceMode, from: string, to: string) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  const query = q.toString();
  replaceUrl(
    `${window.location.pathname}${query ? `?${query}` : ""}${mode === "bulk" ? "#bulk" : ""}`,
  );
}

function trackSingleSearch(ok: boolean) {
  if (ok) track("tool_search", { tool: "distance", mode: "single" });
}

/** State and actions of the distance tool (two ZIP codes, or a bulk list). */
export function useDistanceTool() {
  const [mode, setModeState] = useState<DistanceMode>("single");
  const [fromText, setFrom] = useState<string>(DISTANCE_EXAMPLE.from);
  const [toText, setTo] = useState<string>(DISTANCE_EXAMPLE.to);
  const [errors, setErrors] = useState<{
    from: string | null;
    to: string | null;
  }>({ from: null, to: null });
  const [single, setSingle] = useState<SingleResult>(null);
  const [singleStatus, setSingleStatus] = useState<Status>("idle");
  const [bulkText, setBulkText] = useState(DISTANCE_BULK_EXAMPLE);
  const [bulkFrom, setBulkFrom] = useState<string>(DISTANCE_EXAMPLE.from);
  const [bulkFromError, setBulkFromError] = useState<string | null>(null);
  const [bulk, setBulk] = useState<BulkResult>(null);
  const [bulkStatus, setBulkStatus] = useState<Status>("idle");
  const run = useRef(0);
  const bulkRun = useRef(0);
  // Mode for URL writes after an await: a late single result never drops #bulk.
  const modeRef = useRef<DistanceMode>("single");

  /** Resolves true only when both places were found (counts as a search). */
  const calc = useCallback(async (from: string, to: string) => {
    const id = ++run.current;
    setSingleStatus("loading");
    const [a, b] = await Promise.all([resolvePlace(from), resolvePlace(to)]);
    if (id !== run.current) return false;
    setErrors({ from: a.ok ? null : a.message, to: b.ok ? null : b.message });
    if (!a.ok || !b.ok) {
      // No old result next to a wrong field (Copy / Share would use it, #13).
      setSingle(null);
      setSingleStatus("error");
      return false;
    }
    setSingle({ from: a.place, to: b.place });
    setSingleStatus("ready");
    writeUrl(modeRef.current, from.trim(), to.trim());
    return true;
  }, []);

  const calcBulk = useCallback(async (text: string, fromRaw: string) => {
    const f = parseQuery(fromRaw);
    const fromZip = f.kind === "zip" ? f.zip : null;
    const fromErr =
      f.kind === "error"
        ? f.message
        : f.kind === "empty" || f.kind === "zip"
          ? null
          : "Use a 5-digit ZIP code here.";
    setBulkFromError(fromErr);
    const parsed = parseDistanceLines(text, fromErr ? null : fromZip);
    const id = ++bulkRun.current;
    setBulkStatus("loading");
    try {
      const found = await lookupZips(zipsOfLines(parsed.lines));
      if (id !== bulkRun.current) return;
      setBulk({
        rows: distanceRows(parsed.lines, found),
        truncated: parsed.truncated,
        run: id,
      });
      setBulkStatus("ready");
    } catch {
      // Shown in the result panel (BulkLoadError): the "From" field is fine.
      if (id === bulkRun.current) setBulkStatus("error");
    }
  }, []);

  const setMode = useCallback(
    (next: DistanceMode) => {
      setModeState(next);
      modeRef.current = next;
      writeUrl(next, fromText.trim(), toText.trim());
      if (next === "bulk" && !bulk) void calcBulk(bulkText, bulkFrom);
    },
    [fromText, toText, bulk, bulkText, bulkFrom, calcBulk],
  );

  const swap = useCallback(() => {
    setFrom(toText);
    setTo(fromText);
    return calc(toText, fromText);
  }, [fromText, toText, calc]);

  // A link (?from=&to=, #bulk) or the example on first load.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const from =
      q.get("from")?.slice(0, MAX_QUERY_LENGTH) ?? DISTANCE_EXAMPLE.from;
    const to =
      q.get("to")?.slice(0, MAX_QUERY_LENGTH) ??
      (q.get("from") ? "" : DISTANCE_EXAMPLE.to);
    // "#bulk" (example) or a shared list "#bulk&list=…&from=…".
    const bulk = readBulkHash(window.location.hash);
    if (bulk) modeRef.current = "bulk";
    // Browser-only values: read after mount so the server HTML matches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrom(from);
    setTo(to);
    if (to) void calc(from, to);
    if (bulk) {
      const list = bulk.list ?? DISTANCE_BULK_EXAMPLE;
      const bulkFrom = bulk.from ?? from;
      setModeState("bulk");
      setBulkText(list);
      setBulkFrom(bulkFrom);
      void calcBulk(list, bulkFrom);
    }
  }, [calc, calcBulk]);

  return {
    mode,
    setMode,
    fromText,
    setFrom,
    toText,
    setTo,
    errors,
    single,
    singleStatus,
    // A search counts only when the input is valid (empty / wrong sends nothing).
    calc: () => calc(fromText, toText).then(trackSingleSearch),
    swap: () => swap().then(trackSingleSearch),
    bulkText,
    setBulkText,
    bulkFrom,
    setBulkFrom,
    bulkFromError,
    bulk,
    bulkStatus,
    calcBulk: () => {
      track("bulk_run", {
        tool: "distance",
        lines_bucket: linesBucket(countLines(bulkText)),
      });
      return calcBulk(bulkText, bulkFrom);
    },
  };
}

export type DistanceTool = ReturnType<typeof useDistanceTool>;
