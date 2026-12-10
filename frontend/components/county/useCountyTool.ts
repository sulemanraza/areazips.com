"use client";

import { countLines, linesBucket, track } from "@/lib/analytics/track";
import { replaceUrl } from "@/lib/ui/replace-url";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DATA_ERROR,
  loadCountySplits,
  loadStateZips,
  lookupZip,
  lookupZips,
  type StateCountySplits,
} from "@/lib/data/loaders";
import { readBulkHash } from "@/lib/search/bulk-link";
import {
  groupZipChoices,
  resolveMapQuery,
  type ZipGroup,
} from "@/lib/search/map-search";
import { formatCount } from "@/lib/search/totals";
import { nameChoiceList, type ChoiceItem } from "@/components/ui/ChoiceList";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  closestZipNumber,
  parseQuery,
  MAX_QUERY_LENGTH,
  parseZipList,
  ZIP_MESSAGES,
} from "@/lib/us/zip-input";
import { COUNTY_BULK_EXAMPLE, COUNTY_EXAMPLE_ZIP } from "@/lib/site";
import { countyAnswer, type CountyAnswer } from "@/lib/us/county-shares";

export type CountyMode = "single" | "bulk";

/** Pick list under the field when a place name was typed (GUI audit A). */
export type CountyChoices = {
  title: string;
  items: ChoiceItem[];
  more: string | null;
};

/** A place's ZIP codes to pick from: the county tool needs one ZIP. */
function zipPickList(group: ZipGroup): CountyChoices {
  const { zips, more } = groupZipChoices(group);
  return {
    title: `ZIP codes in ${group.name}`,
    items: zips.map((z) => ({
      label: z.zip,
      detail: z.pop ? `${formatCount(z.pop)} people` : undefined,
    })),
    more: more ? `and ${formatCount(more)} more` : null,
  };
}

/** A place name typed in the ZIP field: "Did you mean" (several states) or its ZIPs to pick. */
async function placeAnswer(
  raw: string,
): Promise<{ choices: CountyChoices | null; message: string }> {
  const r = await resolveMapQuery(raw, null);
  if (r.kind === "choices")
    return { choices: nameChoiceList(r.choices), message: r.message };
  // A failed data load stays a data error, not "not a ZIP".
  if (r.kind === "error" && r.message === DATA_ERROR)
    return { choices: null, message: DATA_ERROR };
  if (r.kind !== "group") return { choices: null, message: NOT_A_ZIP };
  return {
    choices: zipPickList(r.group),
    message: ZIP_MESSAGES.pickZip(r.group.name, r.group.zips.length),
  };
}

type Status = "idle" | "loading" | "ready" | "error";

export type CountyResult = {
  record: ZipRecord;
  /** County file of the ZIP's state (HUD + land shares, CT note). */
  splits: StateCountySplits;
  /** All ZIPs of that state (other ZIPs in the county). */
  stateZips: ZipRecord[];
  /** Main county, its address share and the other counties. */
  answer: CountyAnswer;
} | null;

export type BulkCountyRow = {
  zip: string;
  record: ZipRecord | null;
  splits: StateCountySplits | null;
  /** null = ZIP not in the data. */
  answer: CountyAnswer | null;
};
export type BulkCountyResult = {
  rows: BulkCountyRow[];
  /** Pieces that are not ZIP codes. */
  invalid: string[];
  truncated: boolean;
  /** Counts bulk runs: the map fits each new list once. */
  run: number;
} | null;

/** Only ZIP codes here: "Enter a 5-digit ZIP" for anything else. */
const NOT_A_ZIP = "Enter a 5-digit ZIP code, like 77083.";

function writeUrl(mode: CountyMode, zip: string | null) {
  const q = zip ? `?zip=${zip}` : "";
  replaceUrl(
    `${window.location.pathname}${q}${mode === "bulk" ? "#bulk" : ""}`,
  );
}

/** State and actions of the county lookup (one ZIP, or a bulk list). */
export function useCountyTool() {
  const [mode, setModeState] = useState<CountyMode>("single");
  const [zipText, setZipText] = useState<string>(COUNTY_EXAMPLE_ZIP);
  const [error, setError] = useState<string | null>(null);
  const [choices, setChoices] = useState<CountyChoices | null>(null);
  const [result, setResult] = useState<CountyResult>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [bulkText, setBulkText] = useState(COUNTY_BULK_EXAMPLE);
  const [bulk, setBulk] = useState<BulkCountyResult>(null);
  const [bulkStatus, setBulkStatus] = useState<Status>("idle");
  const run = useRef(0);
  const bulkRun = useRef(0);
  // Mode for URL writes after an await: a late single result never drops #bulk.
  const modeRef = useRef<CountyMode>("single");

  const lookup = useCallback(async (raw: string) => {
    const q = parseQuery(raw);
    // Every lookup (even a wrong entry) makes older answers stale.
    const id = ++run.current;
    // A failed lookup clears the old answer: no result (or Copy / Share)
    // that does not match the field (GUI audit #13).
    const fail = (message: string) => {
      setError(message);
      setResult(null);
      setStatus("error");
    };
    setChoices(null);
    if (q.kind === "city") {
      // A place name: "Did you mean" (several states) or its ZIPs to pick.
      setStatus("loading");
      const a = await placeAnswer(raw);
      if (id !== run.current) return;
      setChoices(a.choices);
      return fail(a.message);
    }
    if (q.kind !== "zip") {
      // Empty or wrong: this tool takes ZIP codes (GUI audit #18).
      return fail(q.kind === "error" ? q.message : NOT_A_ZIP);
    }
    setZipText(q.zip);
    setStatus("loading");
    try {
      const { record, samePrefix } = await lookupZip(q.zip);
      if (!record) {
        const near = closestZipNumber(q.zip, samePrefix);
        if (id !== run.current) return;
        return fail(
          near
            ? ZIP_MESSAGES.notFoundSuggest(q.zip, near)
            : ZIP_MESSAGES.notFound(q.zip),
        );
      }
      const code = record.state.toLowerCase();
      const [splits, stateZips] = await Promise.all([
        loadCountySplits(code),
        loadStateZips(code),
      ]);
      if (id !== run.current) return;
      setError(null);
      const answer = countyAnswer(record, splits.zips.get(record.zip) ?? null);
      setResult({ record, splits, stateZips, answer });
      setStatus("ready");
      writeUrl(modeRef.current, q.zip);
    } catch {
      if (id !== run.current) return;
      fail(DATA_ERROR);
    }
  }, []);

  const lookupBulk = useCallback(async (text: string) => {
    const list = parseZipList(text);
    const id = ++bulkRun.current;
    setBulkStatus("loading");
    try {
      const found = await lookupZips(list.zips);
      const states = [
        ...new Set([...found.values()].map((z) => z.state.toLowerCase())),
      ];
      const files = new Map(
        await Promise.all(
          states.map(async (s) => [s, await loadCountySplits(s)] as const),
        ),
      );
      const rows = list.zips.map((zip) => {
        const record = found.get(zip) ?? null;
        const splits = record
          ? (files.get(record.state.toLowerCase()) ?? null)
          : null;
        const answer = record
          ? countyAnswer(record, splits?.zips.get(zip) ?? null)
          : null;
        return { zip, record, splits, answer };
      });
      if (id !== bulkRun.current) return;
      setBulk({
        rows,
        invalid: list.invalid,
        truncated: list.truncated,
        run: id,
      });
      setBulkStatus("ready");
    } catch {
      if (id !== bulkRun.current) return;
      setBulkStatus("error");
    }
  }, []);

  const setMode = useCallback(
    (next: CountyMode) => {
      setModeState(next);
      modeRef.current = next;
      writeUrl(next, result?.record.zip ?? null);
      if (next === "bulk" && !bulk) void lookupBulk(bulkText);
    },
    [result, bulk, bulkText, lookupBulk],
  );

  // A link (?zip=, #bulk) or the example on first load.
  useEffect(() => {
    const zip = new URLSearchParams(window.location.search)
      .get("zip")
      ?.slice(0, MAX_QUERY_LENGTH);
    // Browser-only values (URL): read after mount so the server HTML matches.
    const bulk = readBulkHash(window.location.hash);
    if (bulk) modeRef.current = "bulk";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void lookup(zip || COUNTY_EXAMPLE_ZIP);
    if (bulk) {
      const list = bulk.list ?? COUNTY_BULK_EXAMPLE;
      setModeState("bulk");
      setBulkText(list);
      void lookupBulk(list);
    }
  }, [lookup, lookupBulk]);

  const search = (text: string) => {
    track("tool_search", { tool: "county", mode: "single" });
    return lookup(text);
  };

  return {
    mode,
    setMode,
    zipText,
    setZipText,
    error,
    choices,
    /** A pick from the list: a place ("Springfield, IL") or one of its ZIPs. */
    pick: (label: string) => {
      setZipText(label);
      return search(label);
    },
    result,
    status,
    lookup: (zip?: string) => search(zip ?? zipText),
    bulkText,
    setBulkText,
    bulk,
    bulkStatus,
    lookupBulk: () => {
      track("bulk_run", {
        tool: "county",
        lines_bucket: linesBucket(countLines(bulkText)),
      });
      return lookupBulk(bulkText);
    },
  };
}

export type CountyTool = ReturnType<typeof useCountyTool>;
