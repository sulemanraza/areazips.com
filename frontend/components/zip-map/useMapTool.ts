"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { resolveMapQuery, type ZipGroup } from "@/lib/search/map-search";
import {
  decodeMapHash,
  encodeMapHash,
  type MapLink,
} from "@/lib/search/map-url";
import type { ZipRecord } from "@/lib/search/inclusion";

/** What the map should show after an action ("fit" target). */
export type Focus =
  | { kind: "us" }
  | { kind: "state" }
  | { kind: "zip"; zip: string }
  | { kind: "group" };

type View = {
  /** Lowercase code of the state whose ZIPs are loaded, or null (US outline only). */
  state: string | null;
  /** ZIP with the yellow outline and the detail card. */
  selected: string | null;
  /** Searched city or county (other ZIPs turn grey). */
  group: ZipGroup | null;
  focus: Focus;
  /** Counts fit requests: the map fits each new one once. */
  seq: number;
};

const START: View = {
  state: null,
  selected: null,
  group: null,
  focus: { kind: "us" },
  seq: 0,
};

/** Put a link in the address bar without a new history entry (null clears it). */
function setLink(link: MapLink) {
  const { pathname, search } = window.location;
  window.history.replaceState(
    null,
    "",
    `${pathname}${search}${link ? encodeMapHash(link) : ""}`,
  );
}

/**
 * State and actions of the ZIP code map: state on screen, selected ZIP,
 * searched group, the search box and its error, and the #zip= / #q= link.
 */
export function useMapTool() {
  const [view, setView] = useState<View>(START);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const runId = useRef(0);

  const pickState = useCallback((code: string | null) => {
    setLink(null);
    setError(null);
    setView((v) => ({
      state: code,
      selected: null,
      group: null,
      focus: code ? { kind: "state" } : { kind: "us" },
      seq: v.seq + 1,
    }));
  }, []);

  /** Select a ZIP; with `fly` the map zooms to it and its neighbors. */
  const showZip = useCallback((z: ZipRecord, fly: boolean) => {
    setLink({ zip: z.zip });
    setView((v) => ({
      state: z.state.toLowerCase(),
      selected: z.zip,
      // Keep the searched group while clicking around inside it.
      group: v.group?.zips.some((g) => g.zip === z.zip) ? v.group : null,
      focus: fly ? { kind: "zip", zip: z.zip } : v.focus,
      seq: fly ? v.seq + 1 : v.seq,
    }));
  }, []);

  const showGroup = useCallback((group: ZipGroup, text: string) => {
    setLink({ q: text });
    setView((v) => ({
      state: group.state,
      selected: null,
      group,
      focus: { kind: "group" },
      seq: v.seq + 1,
    }));
  }, []);

  /** Look up the search text; the newest search wins if answers arrive late. */
  const runQuery = useCallback(
    async (text: string, active: string | null) => {
      const id = ++runId.current;
      setBusy(true);
      const result = await resolveMapQuery(text, active);
      if (id !== runId.current) return;
      setBusy(false);
      if (result.kind === "error") return setError(result.message);
      setError(null);
      if (result.kind === "zip") showZip(result.record, true);
      else showGroup(result.group, text.trim());
    },
    [showZip, showGroup],
  );

  const clearSelection = useCallback(() => {
    setView((v) => (v.selected ? { ...v, selected: null } : v));
  }, []);

  // A link (#zip=… or #q=…) on load and when the hash changes runs that search.
  useEffect(() => {
    const follow = () => {
      const link = decodeMapHash(window.location.hash);
      if (!link) return;
      const text = "zip" in link ? link.zip : link.q;
      setQuery(text);
      runQuery(text, null);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [runQuery]);

  return {
    ...view,
    query,
    setQuery,
    error,
    busy,
    pickState,
    showZip,
    showGroup,
    runQuery,
    clearSelection,
  };
}

export type MapTool = ReturnType<typeof useMapTool>;
