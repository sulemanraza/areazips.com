"use client";

import { useTableExports } from "@/components/ui/useTableExports";
import {
  MAP_EXPORT_HEADER,
  MAP_EXPORT_WIDTHS,
  mapExportCells,
  mapExportFileBase,
  mapExportNotes,
  sortByZip,
} from "@/lib/exports/map-export";
import type { ZipRecord } from "@/lib/search/inclusion";

type Args = {
  inView: readonly ZipRecord[];
  /** Lowercase state code, or null for the whole US. */
  state: string | null;
  stateName: string;
  acsLabel: string;
  toast: (message: string) => void;
};

/** Excel / CSV / copy of the ZIPs in view (the "ZIPs in view" tab). */
export function useMapExports({
  inView,
  state,
  stateName,
  acsLabel,
  toast,
}: Args) {
  return useTableExports({
    table: () => ({
      header: MAP_EXPORT_HEADER,
      rows: sortByZip(inView).map(mapExportCells),
      notes: mapExportNotes(
        `${stateName || "United States"}, the part of the map on screen`,
        acsLabel,
        new Date(),
      ),
      widths: MAP_EXPORT_WIDTHS,
    }),
    fileBase: mapExportFileBase(state),
    copyText: (t) => t.rows.map((r) => r[0]).join(", "),
    noun: "ZIP code",
    toast,
  });
}
