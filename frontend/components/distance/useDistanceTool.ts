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
import type { NameChoices } from "@/lib/search/map-search";
import { COUNTRY } from "@/lib/data/country";
import type { Unit } from "@/lib/search/geo";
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

/**
 * Keep ?from=&to= (+ u=km when not the default unit) and #bulk in the address
 * bar (no new history entry): the share link is this address (GUI audit #15).
 */
function writeUrl(mode: DistanceMode, from: string, to: string, unit: Unit) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  setUnitParam(q, unit);
  const query = q.toString();
  replaceUrl(
    `${window.location.pathname}${query ? `?${query}` : ""}${mode === "bulk" ? "#bulk" : ""}`,
  );
}

/** u=km in a link; the default unit is left out. */
function setUnitParam(q: URLSearchParams, unit: Unit) {
  if (unit === COUNTRY.defaultUnit) q.delete("u");
  else q.set("u", unit);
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
  /** "Did you mean" lists for a bare name in several states (GUI audit A). */
  const [choices, setChoices] = useState<{
    from: NameChoices | null;
    to: NameChoices | null;
  }>({ from: null, to: null });
  const [unit, setUnitState] = useState<Unit>(COUNTRY.defaultUnit);
  const unitRef = useRef<Unit>(COUNTRY.defaultUnit);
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
    setChoices({
      from: a.ok ? null : (a.choices ?? null),
      to: b.ok ? null : (b.choices ?? null),
    });
    if (!a.ok || !b.ok) {
      // No old result next to a wrong field (Copy / Share would use it, #13).
      setSingle(null);
      setSingleStatus("error");
      return false;
    }
    setSingle({ from: a.place, to: b.place });
    setSingleStatus("ready");
    writeUrl(modeRef.current, from.trim(), to.trim(), unitRef.current);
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
      writeUrl(next, fromText.trim(), toText.trim(), unitRef.current);
      if (next === "bulk" && !bulk) void calcBulk(bulkText, bulkFrom);
    },
    [fromText, toText, bulk, bulkText, bulkFrom, calcBulk],
  );

  /** Miles / kilometers, kept in the address bar (u=km) for share links. */
  const setUnit = useCallback((next: Unit) => {
    setUnitState(next);
    unitRef.current = next;
    // Edits only u=: the rest (a shared #bulk&list=…) stays as it is.
    const url = new URL(window.location.href);
    setUnitParam(url.searchParams, next);
    replaceUrl(`${url.pathname}${url.search}${url.hash}`);
  }, []);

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
    // A shared link in kilometers (u=km) opens in kilometers.
    const u = q.get("u");
    if (u === "mi" || u === "km") {
      unitRef.current = u;
      setUnitState(u);
    }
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
    choices,
    /** A "Did you mean" pick: fill that field and measure again. */
    pick: (field: "from" | "to", label: string) => {
      if (field === "from") setFrom(label);
      else setTo(label);
      const [a, b] = field === "from" ? [label, toText] : [fromText, label];
      return calc(a, b).then(trackSingleSearch);
    },
    unit,
    setUnit,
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
