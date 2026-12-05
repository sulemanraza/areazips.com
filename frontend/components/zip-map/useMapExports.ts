"use client";

import { useCallback, useState } from "react";
import { copyText } from "@/lib/exports/clipboard";
import { downloadFile, MIME } from "@/lib/exports/download";
import {
  MAP_EXPORT_HEADER,
  MAP_EXPORT_WIDTHS,
  mapExportCells,
  mapExportFileName,
  mapExportNotes,
  sortByZip,
} from "@/lib/exports/map-export";
import { cellsToCsv, commaList } from "@/lib/exports/export-text";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";

export type MapExportKind = "xlsx" | "csv" | "copy";
export type MapExportStatus = "idle" | "working" | "done" | "error";

type Input = {
  rows: readonly ZipRecord[];
  /** Lowercase state code on screen (file name), or null. */
  state: string | null;
  /** "Texas, the part of the map on screen" – for the About sheet. */
  where: string;
  acsLabel: string;
  toast: (text: string) => void;
};

const zips = (n: number) => `${formatCount(n)} ZIP code${n === 1 ? "" : "s"}`;

/** Excel / CSV / copy of the ZIPs in view (ZIP order; Excel ZIP column = text). */
export function useMapExports(p: Input) {
  const [state, setState] = useState<{
    kind: MapExportKind | null;
    status: MapExportStatus;
  }>({ kind: null, status: "idle" });

  const run = useCallback(
    async (kind: MapExportKind) => {
      const rows = sortByZip(p.rows);
      if (!rows.length) return p.toast("No ZIP codes in view to export.");
      setState({ kind, status: "working" });
      try {
        let message: string;
        if (kind === "copy") {
          message = (await copyText(commaList(rows)))
            ? `Copied ${zips(rows.length)}`
            : "Copy failed – your browser blocked the clipboard.";
        } else if (kind === "csv") {
          const cells = rows.map(mapExportCells);
          downloadFile(
            mapExportFileName(p.state, "csv"),
            cellsToCsv(MAP_EXPORT_HEADER, cells),
            MIME.csv,
          );
          message = `CSV saved: ${zips(rows.length)}`;
        } else {
          p.toast("Preparing the Excel file…");
          const { sheetsToBlob, tableSheets } =
            await import("@/lib/exports/export-excel");
          const blob = await sheetsToBlob(
            tableSheets({
              header: MAP_EXPORT_HEADER,
              rows: rows.map(mapExportCells),
              notes: mapExportNotes(p.where, p.acsLabel, new Date()),
              widths: MAP_EXPORT_WIDTHS,
            }),
          );
          downloadFile(mapExportFileName(p.state, "xlsx"), blob);
          message = `Excel file saved: ${zips(rows.length)}`;
        }
        p.toast(message);
        setState({ kind, status: "done" });
      } catch {
        setState({ kind, status: "error" });
        p.toast("Sorry, that export failed. Please try again.");
      }
    },
    [p],
  );
  return { run, ...state };
}
