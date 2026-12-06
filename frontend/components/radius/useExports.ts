"use client";

import { useCallback, useMemo, useState } from "react";
import { copyText } from "@/lib/exports/clipboard";
import { downloadFile, MIME } from "@/lib/exports/download";
import {
  buildExportRows,
  exportFileName,
  type ExportContext,
  type ExportRow,
  type ShapeLookup,
} from "@/lib/exports/export-rows";
import {
  adRows,
  batchCount,
  batchSlice,
  commaList,
  googleAdsList,
  lineList,
  metaAdsList,
  toCsv,
  toGeoJson,
  toKml,
} from "@/lib/exports/export-text";
import type { ZipHit, ZipType } from "@/lib/search/inclusion";
import { DEFAULT_PNG_OPTIONS, type PngOptions } from "@/lib/map/png-layout";
import { GOOGLE_ADS_PASTE_LIMIT } from "@/lib/site";
import { formatCount } from "@/lib/search/totals";

export type ExportKind =
  | "xlsx"
  | "csv"
  | "comma"
  | "lines"
  | "google-ads"
  | "meta-ads"
  | "kml"
  | "geojson"
  | "png";

/** "working" while a file is made; tests and the button state read it. */
export type ExportStatus = "idle" | "working" | "done" | "error";

export type ExportInput = {
  area: readonly ZipHit[];
  po: readonly ZipHit[];
  tab: ZipType;
  excluded: ReadonlySet<string>;
  shapes: ShapeLookup;
  ctx: ExportContext;
  stateName: (code: string) => string;
  /** Makes the map picture (canvas code is loaded by the caller on click). */
  makePng: (summary: string, opts: PngOptions) => Promise<Blob>;
  toast: (text: string) => void;
};

/** One export run: the rows and helpers every action needs. */
type Job = ExportInput & {
  rows: ExportRow[];
  /** Area ZIPs for the ad lists (for Google Ads: only the current batch). */
  ads: ExportRow[];
  /** Google Ads paste batch: index (0-based) and count. */
  batch: { index: number; total: number };
  file: (ext: string) => string;
  /** Map PNG options from its popover. */
  png: PngOptions;
};

const zips = (count: number) =>
  `${formatCount(count)} ZIP code${count === 1 ? "" : "s"}`;

const COPY_FAILED = "Copy failed – your browser blocked the clipboard.";

async function copy(text: string, done: string): Promise<string> {
  return (await copyText(text)) ? done : COPY_FAILED;
}

function save(j: Job, ext: string, data: string, type: string, what: string) {
  downloadFile(j.file(ext), data, type);
  return `${what} saved: ${zips(j.rows.length)}`;
}

/** What each button does; returns the message for the toast. */
const ACTIONS: Record<ExportKind, (j: Job) => Promise<string> | string> = {
  async xlsx(j) {
    j.toast("Preparing the Excel file…");
    const { makeExcelBlob } = await import("@/lib/exports/export-excel");
    downloadFile(j.file("xlsx"), await makeExcelBlob(j.rows, j.ctx));
    return `Excel file saved: ${zips(j.rows.length)}`;
  },
  csv: (j) => save(j, "csv", toCsv(j.rows, j.ctx.unit), MIME.csv, "CSV"),
  comma: (j) =>
    copy(commaList(j.rows), `Copied ${zips(j.rows.length)} (comma list)`),
  lines: (j) =>
    copy(lineList(j.rows), `Copied ${zips(j.rows.length)} (one per line)`),
  "google-ads": (j) => {
    const text = googleAdsList(j.ads, j.stateName);
    const { index, total } = j.batch;
    const what =
      total > 1
        ? `batch ${index + 1} of ${total} (${zips(j.ads.length)})`
        : zips(j.ads.length);
    return copy(text, `Copied ${what} for Google Ads.`);
  },
  "meta-ads": (j) =>
    copy(metaAdsList(j.ads), `Copied ${zips(j.ads.length)} for Meta Ads.`),
  kml: (j) =>
    save(
      j,
      "kml",
      toKml(j.rows, j.shapes, j.ctx.unit, j.file("kml")),
      MIME.kml,
      "KML",
    ),
  geojson: (j) =>
    save(
      j,
      "geojson",
      toGeoJson(j.rows, j.shapes, j.ctx.unit),
      MIME.geojson,
      "GeoJSON",
    ),
  async png(j) {
    j.toast("Preparing the map picture…");
    const { centers, rings, unit } = j.ctx;
    const summary = `${zips(j.rows.length)} within ${rings[rings.length - 1]} ${unit} of ${centers[0] ?? ""}`;
    downloadFile(j.file("png"), await j.makePng(summary, j.png));
    return "Map picture saved";
  },
};

const isAdList = (k: ExportKind) => k === "google-ads" || k === "meta-ads";

/**
 * Every export of the radius results. Rows = included ZIPs of the current tab
 * (state filter already applied); the ad lists always use the area ZIPs
 * (PO Box / unique ZIPs are left out).
 */
export function useExports(p: ExportInput) {
  const [state, setState] = useState<{
    kind: ExportKind | null;
    status: ExportStatus;
  }>({ kind: null, status: "idle" });
  const ads = useMemo(
    () => adRows(buildExportRows(p.area, p.excluded, p.ctx)),
    [p.area, p.excluded, p.ctx],
  );
  // Google Ads takes GOOGLE_ADS_PASTE_LIMIT lines per paste: each click copies
  // the next batch. A new result list starts again at batch 1.
  const total = batchCount(ads.length, GOOGLE_ADS_PASTE_LIMIT);
  const [batchState, setBatchState] = useState({ of: ads, next: 0 });
  const next = batchState.of === ads ? batchState.next : 0;

  const run = useCallback(
    async (kind: ExportKind, png: PngOptions = DEFAULT_PNG_OPTIONS) => {
      const rows = buildExportRows(
        p.tab === "po" ? p.po : p.area,
        p.excluded,
        p.ctx,
      );
      if ((isAdList(kind) ? ads : rows).length === 0) {
        p.toast(
          isAdList(kind)
            ? "No area ZIP codes to copy."
            : "No ZIP codes to export.",
        );
        return;
      }
      const google = kind === "google-ads";
      const job: Job = {
        ...p,
        rows,
        ads: google ? batchSlice(ads, GOOGLE_ADS_PASTE_LIMIT, next) : ads,
        batch: { index: next, total },
        file: (ext) => exportFileName(p.ctx, ext, p.tab),
        png,
      };
      setState({ kind, status: "working" });
      try {
        const message = await ACTIONS[kind](job);
        p.toast(message);
        // Move to the next batch only when this one really reached the clipboard.
        if (google && message !== COPY_FAILED) {
          setBatchState({ of: ads, next: (next + 1) % total });
        }
        setState({ kind, status: "done" });
      } catch {
        setState({ kind, status: "error" });
        p.toast("Sorry, that export failed. Please try again.");
      }
    },
    [p, ads, next, total],
  );

  return { run, ...state, googleBatch: { next, total } };
}
