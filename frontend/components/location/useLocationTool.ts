"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  NO_FILTER,
  type LocFilter,
  type LocSortKey,
} from "@/lib/search/location-list";
import { decodeLocHash, encodeLocHash } from "@/lib/search/location-url";
import { HASH_WRITE_DELAY_MS } from "@/lib/site";
import { replaceUrl } from "@/lib/ui/replace-url";

export type LocTab = "list" | "details";
export type LocSort = [LocSortKey, 1 | -1];

/** Scroll the tool into view (county card links: "#zip=77002", "#c=48201"). */
function showTool(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight)
    el.scrollIntoView({ block: "start" });
}

/**
 * Filters, sort, picked ZIP and tab of a state / city page's tool. The hash
 * keeps the filters and the ZIP (share links, county card links); it is read
 * on load and when it changes, and written without new history entries.
 */
export function useLocationTool(toolId: string) {
  const [filter, setFilterState] = useState<LocFilter>(NO_FILTER);
  const [sort, setSort] = useState<LocSort>(["zip", 1]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<LocTab>("list");
  // The hash we wrote last: our own hashchange events are not links.
  const written = useRef("");
  // Pending hash write of the search box (see `write`).
  const timer = useRef(0);

  useEffect(() => {
    const read = (scroll: boolean) => {
      const hash = window.location.hash;
      if (hash === written.current) return;
      // A link wins over a search-box write still waiting to happen.
      window.clearTimeout(timer.current);
      const link = decodeLocHash(hash);
      setFilterState(link.filter);
      setSelected(link.zip);
      setTab(link.zip ? "details" : "list");
      if (scroll && hash) showTool(toolId);
    };
    read(false);
    const onHash = () => read(true);
    window.addEventListener("hashchange", onHash);
    const pending = timer;
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.clearTimeout(pending.current);
    };
  }, [toolId]);

  // Typing in the search box writes the hash once it pauses (browsers limit
  // history.replaceState calls); every other change writes it at once.
  const write = useCallback(
    (f: LocFilter, zip: string | null, soon = false) => {
      const hash = encodeLocHash({ filter: f, zip });
      written.current = hash;
      const put = () =>
        replaceUrl(
          `${window.location.pathname}${window.location.search}${hash}`,
        );
      window.clearTimeout(timer.current);
      if (soon) timer.current = window.setTimeout(put, HASH_WRITE_DELAY_MS);
      else put();
    },
    [],
  );

  const setFilter = useCallback(
    (f: LocFilter) => {
      setFilterState(f);
      write(f, selected, f.q !== filter.q);
    },
    [selected, filter.q, write],
  );
  const select = useCallback(
    (zip: string | null) => {
      setSelected(zip);
      setTab(zip ? "details" : "list");
      write(filter, zip);
    },
    [filter, write],
  );
  return { filter, setFilter, sort, setSort, selected, select, tab, setTab };
}

export type LocationTool = ReturnType<typeof useLocationTool>;
