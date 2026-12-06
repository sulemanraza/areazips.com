"use client";

import type { RefObject } from "react";
import type { ZipMapHandle } from "@/components/map/ZipMap";
import {
  pngHandler,
  shareHandler,
  tableHandlers,
} from "@/components/ui/exportHandlers";
import { useExportActions } from "@/components/ui/useExportActions";
import {
  locationCells,
  locationFileBase,
  locationHeader,
  locationNotes,
  LOCATION_WIDTHS,
} from "@/lib/exports/location-export";
import { sortRows, type LocRow } from "@/lib/search/location-list";
import { formatCount } from "@/lib/search/totals";
import type { LocationToolData } from "./types";

type Args = {
  d: LocationToolData;
  /** The rows the list shows (after filters). */
  rows: readonly LocRow[];
  /** "County: Harris County" etc. for the file notes. */
  filterText: string;
  mapRef: RefObject<ZipMapHandle | null>;
  toast: (text: string) => void;
};

const zipsText = (n: number) =>
  `${formatCount(n)} ZIP code${n === 1 ? "" : "s"}`;

/**
 * Exports of a state / city page's list: Excel (ZIP as text) / CSV / copy of
 * the ZIPs shown (ZIP order, every column), the map picture and a share link
 * (the hash keeps the filters).
 */
export function useLocationExports({
  d,
  rows,
  filterText,
  mapRef,
  toast,
}: Args) {
  const center = d.center?.label ?? null;
  const fileBase = locationFileBase(d.state, d.slug ?? undefined);
  const state = d.state.toUpperCase();
  return useExportActions(
    {
      ...tableHandlers({
        table: () => ({
          header: locationHeader(center),
          rows: sortRows(rows, "zip", 1).map((r) =>
            locationCells(r, state, !!center),
          ),
          notes: locationNotes({
            page: d.place,
            path: d.path,
            filter: filterText,
            acsLabel: d.acsLabel,
            hudVersion: d.hudVersion,
            center: d.center ? `${d.center.label} (${d.center.source})` : null,
            date: new Date(),
          }),
          widths: LOCATION_WIDTHS,
        }),
        fileBase,
        copyText: (t) => t.rows.map((r) => r[0]).join(", "),
        noun: "ZIP code",
        toast,
      }),
      png: pngHandler({
        map: mapRef,
        summary: () =>
          `${d.place}: ${zipsText(rows.length)}${filterText ? ` (${filterText})` : ""}`,
        fileBase,
        toast,
      }),
      share: shareHandler(() => window.location.href),
    },
    toast,
  );
}
