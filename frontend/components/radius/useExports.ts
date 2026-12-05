"use client";

import { useCallback, useState } from "react";
import { copyText } from "@/lib/clipboard";
import { downloadFile, MIME } from "@/lib/download";
import {
  buildExportRows,
  exportFileName,
  type ExportContext,
  type ExportRow,
  type ShapeLookup,
} from "@/lib/export-rows";
import {
  adRows,
  commaList,
  googleAdsList,
  lineList,
  metaAdsList,
  toCsv,
  toGeoJson,
  toKml,
} from "@/lib/export-text";
import type { ZipHit, ZipType } from "@/lib/inclusion";
import { GOOGLE_ADS_PASTE_LIMIT } from "@/lib/site";
import { formatCount } from "@/lib/totals";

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
  makePng: (summary: string) => Promise<Blob>;
  toast: (text: string) => void;
};

/** One export run: the rows and helpers every action needs. */
type Job = ExportInput & {
  rows: ExportRow[];
  ads: ExportRow[];
  file: (ext: string) => string;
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
    const { makeExcelBlob } = await import("@/lib/export-excel");
    downloadFile(j.file("xlsx"), await makeExcelBlob(j.rows, j.ctx));
    return `Excel file saved: ${zips(j.rows.length)}`;
  },
  csv: (j) => save(j, "csv", toCsv(j.rows, j.ctx.unit), MIME.csv, "CSV"),
  comma: (j) =>
    copy(commaList(j.rows), `Copied ${zips(j.rows.length)} (comma list)`),
  lines: (j) =>
    copy(lineList(j.rows), `Copied ${zips(j.rows.length)} (one per line)`),
  "google-ads": (j) => {
    const many = j.ads.length > GOOGLE_ADS_PASTE_LIMIT;
    const note = many
      ? ` Google takes ${formatCount(GOOGLE_ADS_PASTE_LIMIT)} per paste.`
      : "";
    const text = googleAdsList(j.ads, j.stateName);
    return copy(text, `Copied ${zips(j.ads.length)} for Google Ads.${note}`);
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
    downloadFile(j.file("png"), await j.makePng(summary));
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

  const run = useCallback(
    async (kind: ExportKind) => {
      const rows = buildExportRows(
        p.tab === "po" ? p.po : p.area,
        p.excluded,
        p.ctx,
      );
      const ads = adRows(buildExportRows(p.area, p.excluded, p.ctx));
      if ((isAdList(kind) ? ads : rows).length === 0) {
        p.toast(
          isAdList(kind)
            ? "No area ZIP codes to copy."
            : "No ZIP codes to export.",
        );
        return;
      }
      const file = (ext: string) => exportFileName(p.ctx, ext, p.tab);
      setState({ kind, status: "working" });
      try {
        p.toast(await ACTIONS[kind]({ ...p, rows, ads, file }));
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
