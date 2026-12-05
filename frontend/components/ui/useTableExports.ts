"use client";

import { useCallback, useState } from "react";
import { copyText } from "@/lib/exports/clipboard";
import { downloadFile, MIME } from "@/lib/exports/download";
import type { ExcelTable } from "@/lib/exports/export-excel";
import { cellsToCsv } from "@/lib/exports/export-text";
import { formatCount } from "@/lib/search/totals";

export type TableExportKind = "xlsx" | "csv" | "copy";
export type TableExportStatus = "idle" | "working" | "done" | "error";

type Input = {
  /** The table to export; made on click, so it is always the current one. */
  table: () => ExcelTable;
  /** File name without extension, e.g. "areazips-distances". */
  fileBase: string;
  /** Text for the copy button (default: the table as tab-separated lines). */
  copyText?: (t: ExcelTable) => string;
  /** "ZIP code" / "row" – used in the toast ("Copied 12 rows"). */
  noun?: string;
  toast: (text: string) => void;
};

/** Table as tab-separated lines with the header (pastes into Excel / Sheets). */
export function tableAsTsv(t: ExcelTable): string {
  return [t.header, ...t.rows].map((r) => r.join("\t")).join("\n");
}

/**
 * Excel / CSV / copy of any result table (ZIP map in view, bulk distance, bulk
 * county). The Excel writer is loaded only on click; Excel keeps the text columns.
 */
export function useTableExports(p: Input) {
  const [state, setState] = useState<{
    kind: TableExportKind | null;
    status: TableExportStatus;
  }>({ kind: null, status: "idle" });
  const run = useCallback(
    async (kind: TableExportKind) => {
      const t = p.table();
      const n = t.rows.length;
      const what = `${formatCount(n)} ${p.noun ?? "row"}${n === 1 ? "" : "s"}`;
      if (!n) return p.toast("Nothing to export yet.");
      setState({ kind, status: "working" });
      try {
        if (kind === "copy") {
          const ok = await copyText((p.copyText ?? tableAsTsv)(t));
          p.toast(
            ok
              ? `Copied ${what}`
              : "Copy failed – your browser blocked the clipboard.",
          );
        } else if (kind === "csv") {
          downloadFile(
            `${p.fileBase}.csv`,
            cellsToCsv(t.header, t.rows),
            MIME.csv,
          );
          p.toast(`CSV saved: ${what}`);
        } else {
          p.toast("Preparing the Excel file…");
          const { sheetsToBlob, tableSheets } =
            await import("@/lib/exports/export-excel");
          downloadFile(
            `${p.fileBase}.xlsx`,
            await sheetsToBlob(tableSheets(t)),
          );
          p.toast(`Excel file saved: ${what}`);
        }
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

export type TableExports = ReturnType<typeof useTableExports>;
