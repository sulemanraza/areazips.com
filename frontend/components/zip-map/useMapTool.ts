"use client";

import { replaceUrl } from "@/lib/ui/replace-url";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  resolveMapQuery,
  type NameChoices,
  type ZipGroup,
} from "@/lib/search/map-search";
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

/** Right panel tab: one ZIP / group, or the list of ZIPs in view. */
export type SideTab = "details" | "list";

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
  /** Selecting opens the details; clearing or a new state shows the list. */
  tab: SideTab;
};

const START: View = {
  state: null,
  selected: null,
  group: null,
  focus: { kind: "us" },
  seq: 0,
  tab: "list",
};

/** Put a link in the address bar without a new history entry (null clears it). */
function setLink(link: MapLink) {
  const { pathname, search } = window.location;
  replaceUrl(`${pathname}${search}${link ? encodeMapHash(link) : ""}`);
}

/**
 * State and actions of the ZIP code map: state on screen, selected ZIP,
 * searched group, the search box and its error, and the #zip= / #q= link.
 */
export function useMapTool() {
  const [view, setView] = useState<View>(START);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  /** "Did you mean" list for a bare name in several states (GUI audit A). */
  const [choices, setChoices] = useState<NameChoices | null>(null);
  const [busy, setBusy] = useState(false);
  const runId = useRef(0);

  // The search box never keeps text from another place: it shows the
  // selected ZIP or the searched group, and is cleared otherwise.
  const pickState = useCallback((code: string | null) => {
    // A search still on its way must not take the map away from this state.
    runId.current++;
    setBusy(false);
    setLink(null);
    setError(null);
    setChoices(null);
    setQuery("");
    setView((v) => ({
      state: code,
      selected: null,
      group: null,
      focus: code ? { kind: "state" } : { kind: "us" },
      seq: v.seq + 1,
      tab: "list",
    }));
  }, []);

  /** Select a ZIP; with `fly` the map zooms to it and its neighbors. */
  const showZip = useCallback((z: ZipRecord, fly: boolean) => {
    setLink({ zip: z.zip });
    setError(null);
    setChoices(null);
    setQuery(z.zip);
    setView((v) => ({
      state: z.state.toLowerCase(),
      selected: z.zip,
      // Keep the searched group while clicking around inside it.
      group: v.group?.zips.some((g) => g.zip === z.zip) ? v.group : null,
      focus: fly ? { kind: "zip", zip: z.zip } : v.focus,
      seq: fly ? v.seq + 1 : v.seq,
      tab: "details",
    }));
  }, []);

  const showGroup = useCallback((group: ZipGroup, text: string) => {
    setLink({ q: text });
    setQuery(group.name);
    setView((v) => ({
      state: group.state,
      selected: null,
      group,
      focus: { kind: "group" },
      seq: v.seq + 1,
      tab: "details",
    }));
  }, []);

  /**
   * Look up the search text; the newest search wins if answers arrive late.
   * Resolves true only when something was found (counts as a search).
   */
  const runQuery = useCallback(
    async (text: string, active: string | null) => {
      const id = ++runId.current;
      setBusy(true);
      const result = await resolveMapQuery(text, active);
      if (id !== runId.current) return false;
      setBusy(false);
      setChoices(result.kind === "choices" ? result.choices : null);
      if (result.kind === "error" || result.kind === "choices") {
        setError(result.message);
        return false;
      }
      setError(null);
      if (result.kind === "zip") showZip(result.record, true);
      else showGroup(result.group, text.trim());
      return true;
    },
    [showZip, showGroup],
  );

  // Latest view for handlers that need it outside a state update.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  });

  const clearSelection = useCallback(() => {
    setQuery(viewRef.current.group?.name ?? "");
    setView((v) =>
      v.selected || v.tab !== "list"
        ? { ...v, selected: null, tab: "list" }
        : v,
    );
  }, []);

  const setTab = useCallback((tab: SideTab) => {
    setView((v) => (v.tab === tab ? v : { ...v, tab }));
  }, []);

  // A link (#zip=… or #q=…) on load and when the hash changes runs that search.
  useEffect(() => {
    const follow = () => {
      const link = decodeMapHash(window.location.hash);
      if (!link) return;
      const text = "zip" in link ? link.zip : link.q;
      setQuery(text);
      void runQuery(text, null);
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
    choices,
    busy,
    pickState,
    showZip,
    showGroup,
    runQuery,
    clearSelection,
    setTab,
  };
}

export type MapTool = ReturnType<typeof useMapTool>;
