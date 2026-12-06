"use client";

// Export / share actions that several tools share. Each returns the toast text.
import type { RefObject } from "react";
import type { ZipMapHandle } from "@/components/map/ZipMap";
import { copyText } from "@/lib/exports/clipboard";
import { downloadFile, MIME } from "@/lib/exports/download";
import type { ExcelTable } from "@/lib/exports/export-excel";
import { cellsToCsv } from "@/lib/exports/export-text";
import { DEFAULT_PNG_OPTIONS, type PngOptions } from "@/lib/map/png-layout";
import { formatCount } from "@/lib/search/totals";
import type { ExportHandler } from "./useExportActions";

export const COPY_FAILED = "Copy failed – your browser blocked the clipboard.";

/** Copy text; the toast says `done` or that the browser blocked it. */
export async function copyWithToast(
  text: string,
  done: string,
): Promise<string> {
  return (await copyText(text)) ? done : COPY_FAILED;
}

/** Table as tab-separated lines with the header (pastes into Excel / Sheets). */
export function tableAsTsv(t: ExcelTable): string {
  return [t.header, ...t.rows].map((r) => r.join("\t")).join("\n");
}

type TableInput = {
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

/**
 * Excel / CSV / copy of a result table (ZIP map in view, bulk distance, bulk
 * county, county ZIP list). The Excel writer is loaded only on click; Excel
 * keeps the text columns (leading zeros).
 */
export function tableHandlers(p: TableInput): {
  xlsx: ExportHandler;
  csv: ExportHandler;
  copy: ExportHandler;
} {
  const what = (n: number) =>
    `${formatCount(n)} ${p.noun ?? "row"}${n === 1 ? "" : "s"}`;
  const withRows = (fn: (t: ExcelTable) => Promise<string> | string) => () => {
    const t = p.table();
    return t.rows.length ? fn(t) : "Nothing to export yet.";
  };
  return {
    xlsx: withRows(async (t) => {
      p.toast("Preparing the Excel file…");
      const { sheetsToBlob, tableSheets } =
        await import("@/lib/exports/export-excel");
      downloadFile(`${p.fileBase}.xlsx`, await sheetsToBlob(tableSheets(t)));
      return `Excel file saved: ${what(t.rows.length)}`;
    }),
    csv: withRows((t) => {
      downloadFile(`${p.fileBase}.csv`, cellsToCsv(t.header, t.rows), MIME.csv);
      return `CSV saved: ${what(t.rows.length)}`;
    }),
    copy: withRows((t) =>
      copyWithToast(
        (p.copyText ?? tableAsTsv)(t),
        `Copied ${what(t.rows.length)}`,
      ),
    ),
  };
}

type PngInput = {
  map: { current: ZipMapHandle | null };
  summary: () => string;
  fileBase: string;
  toast: (text: string) => void;
  /** Share link of this view (QR code on the picture); none / null = the page URL. */
  shareUrl?: () => string | null;
  /** Bulk results: every result fitted and labelled, not just the view. */
  fitAll?: boolean;
};

/**
 * The map PNG as a Blob: takes the map's picture, draws it with title, key
 * and footer (canvas + QR code load here), and gives the map its view back.
 */
export async function renderMapPng(
  map: RefObject<ZipMapHandle | null>,
  options: PngOptions,
  info: { summary: string; shareUrl: string; fitAll: boolean },
): Promise<Blob> {
  // Read at click time (the map handle is set after the first render).
  const pic = await map.current?.getPicture({ fitAll: info.fitAll });
  if (!pic) throw new Error("map not ready");
  try {
    const { mapToPng } = await import("@/lib/map/map-png");
    return await mapToPng(pic.svg, {
      options,
      summary: info.summary,
      shareUrl: info.shareUrl,
      legend: pic.legend,
      box: pic.box,
    });
  } finally {
    pic.done();
  }
}

/**
 * "Map PNG": the SVG map as the user sees it (street map camera included), or
 * every bulk result, at the chosen size with title, key and the AreaZips
 * footer (QR code to the share link). Canvas and QR code load on click.
 */
export function pngHandler(p: PngInput): ExportHandler {
  return async (opts = DEFAULT_PNG_OPTIONS) => {
    p.toast("Preparing the map picture…");
    const blob = await renderMapPng(p.map, opts, {
      summary: p.summary(),
      shareUrl: p.shareUrl?.() ?? window.location.href,
      fitAll: !!p.fitAll,
    });
    downloadFile(`${p.fileBase}-map.png`, blob);
    return "Map picture saved";
  };
}

/** "Share link": copies the page link (the tool keeps its state in the URL). */
export function shareHandler(url: () => string | null): ExportHandler {
  return async () => {
    const link = url();
    if (!link) return "This list is too long for a link – use Excel or CSV.";
    return (await copyText(link))
      ? "Share link copied"
      : "Copy the link from the address bar";
  };
}
