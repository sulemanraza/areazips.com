"use client";

import { useState } from "react";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import { DATA_ERROR, loadStateZips } from "@/lib/data/loaders";
import { formatCount } from "@/lib/search/totals";
import { placeCounts } from "@/lib/us/location-facts";

/**
 * "All N places" of a state page: the long list is made from the state's ZIP
 * file only when opened, so it does not make the page's HTML bigger (TX: 1,400
 * names). The first `skip` places are the cards above it.
 */
export function AllPlaces({
  state,
  total,
  skip,
}: {
  state: string;
  total: number;
  skip: number;
}) {
  const [open, setOpen] = useState(false);
  const zips = useAsyncValue(open ? state : null, () => loadStateZips(state));
  const rest = zips.value ? placeCounts(zips.value).slice(skip) : null;
  return (
    <details
      className="all-places"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>All {formatCount(total)} places</summary>
      <p className="place-text" aria-live="polite">
        {zips.failed
          ? DATA_ERROR
          : rest
            ? rest.map((p) => `${p.name} (${formatCount(p.zips)})`).join(" · ")
            : "Loading…"}
      </p>
    </details>
  );
}
