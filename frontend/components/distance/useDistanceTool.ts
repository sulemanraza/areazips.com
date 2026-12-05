"use client";

import { replaceUrl } from "@/lib/ui/replace-url";
import { useCallback, useEffect, useRef, useState } from "react";
import { DATA_ERROR, lookupZips } from "@/lib/data/loaders";
import {
  distanceRows,
  parseDistanceLines,
  zipsOfLines,
  type DistanceRow,
} from "@/lib/search/distance-bulk";
import { resolvePlace, type Place } from "@/lib/search/place";
import { parseQuery } from "@/lib/us/zip-input";
import { DISTANCE_BULK_EXAMPLE, DISTANCE_EXAMPLE } from "@/lib/site";

export type DistanceMode = "single" | "bulk";
type Status = "idle" | "loading" | "ready" | "error";

export type SingleResult = { from: Place; to: Place } | null;
export type BulkResult = {
  rows: DistanceRow[];
  truncated: boolean;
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

  const calc = useCallback(async (from: string, to: string) => {
    const id = ++run.current;
    setSingleStatus("loading");
    const [a, b] = await Promise.all([resolvePlace(from), resolvePlace(to)]);
    if (id !== run.current) return;
    setErrors({ from: a.ok ? null : a.message, to: b.ok ? null : b.message });
    if (!a.ok || !b.ok) return setSingleStatus("error");
    setSingle({ from: a.place, to: b.place });
    setSingleStatus("ready");
    writeUrl("single", from.trim(), to.trim());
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
    setBulkStatus("loading");
    try {
      const found = await lookupZips(zipsOfLines(parsed.lines));
      setBulk({
        rows: distanceRows(parsed.lines, found),
        truncated: parsed.truncated,
      });
      setBulkStatus("ready");
    } catch {
      setBulkStatus("error");
      setBulkFromError(DATA_ERROR);
    }
  }, []);

  const setMode = useCallback(
    (next: DistanceMode) => {
      setModeState(next);
      writeUrl(next, fromText.trim(), toText.trim());
      if (next === "bulk" && !bulk) void calcBulk(bulkText, bulkFrom);
    },
    [fromText, toText, bulk, bulkText, bulkFrom, calcBulk],
  );

  const swap = useCallback(() => {
    setFrom(toText);
    setTo(fromText);
    void calc(toText, fromText);
  }, [fromText, toText, calc]);

  // A link (?from=&to=, #bulk) or the example on first load.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const from = q.get("from")?.slice(0, 80) ?? DISTANCE_EXAMPLE.from;
    const to =
      q.get("to")?.slice(0, 80) ?? (q.get("from") ? "" : DISTANCE_EXAMPLE.to);
    // Browser-only values: read after mount so the server HTML matches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrom(from);
    setTo(to);
    if (to) void calc(from, to);
    if (window.location.hash === "#bulk") {
      setModeState("bulk");
      void calcBulk(DISTANCE_BULK_EXAMPLE, from);
      setBulkFrom(from);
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
    calc: () => calc(fromText, toText),
    swap,
    bulkText,
    setBulkText,
    bulkFrom,
    setBulkFrom,
    bulkFromError,
    bulk,
    bulkStatus,
    calcBulk: () => calcBulk(bulkText, bulkFrom),
  };
}

export type DistanceTool = ReturnType<typeof useDistanceTool>;
