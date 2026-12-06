"use client";

import type { RefObject } from "react";
import type { ZipMapHandle } from "@/components/map/ZipMap";
import {
  copyWithToast,
  pngHandler,
  shareHandler,
  tableHandlers,
} from "@/components/ui/exportHandlers";
import {
  useExportActions,
  type ExportHandlers,
} from "@/components/ui/useExportActions";
import {
  countyExportTable,
  countyZipsExportTable,
} from "@/lib/exports/county-export";
import type { ZipRecord } from "@/lib/search/inclusion";
import { bulkHash } from "@/lib/search/bulk-link";
import { formatCount } from "@/lib/search/totals";
import { countyResultText } from "./CountyResult";
import type { CountyTool } from "./useCountyTool";

export type CountyTab = "details" | "zips";

type Args = {
  t: CountyTool;
  tab: CountyTab;
  /** Other ZIPs whose main county is the looked-up ZIP's county. */
  others: readonly ZipRecord[];
  mapRef: RefObject<ZipMapHandle | null>;
  toast: (text: string) => void;
};

const FILE_BASE = "areazips-county-by-zip";

/**
 * Exports of the county tool. One ZIP: "Copy result" (details tab) or the
 * county's ZIP list (Excel / CSV / copy, ZIPs tab). Bulk: the table. Always
 * the map picture and a share link.
 */
export function useCountyExports({ t, tab, others, mapRef, toast }: Args) {
  const r = t.result;
  const found = (t.bulk?.rows ?? []).filter((row) => row.record).length;
  const shareUrl = () => {
    if (t.mode === "single") return window.location.href;
    const hash = bulkHash(t.bulkText);
    return hash
      ? `${window.location.origin}${window.location.pathname}${hash}`
      : null;
  };
  const shared: ExportHandlers = {
    png: pngHandler({
      map: mapRef,
      summary: () =>
        t.mode === "single" && r
          ? `ZIP ${r.record.zip} is in ${r.answer.county.name}, ${r.record.state}`
          : `${formatCount(found)} ZIP codes by county`,
      fileBase: FILE_BASE,
      toast,
      shareUrl,
      fitAll: t.mode === "bulk",
    }),
    share: shareHandler(shareUrl),
  };
  let handlers: ExportHandlers;
  if (t.mode === "bulk") {
    handlers = {
      ...tableHandlers({
        table: () =>
          countyExportTable(
            t.bulk?.rows ?? [],
            t.bulk?.invalid.length ?? 0,
            new Date(),
          ),
        fileBase: FILE_BASE,
        noun: "ZIP code",
        toast,
      }),
      ...shared,
    };
  } else if (tab === "zips" && r) {
    handlers = {
      ...tableHandlers({
        table: () => countyZipsExportTable(r.answer.county, others, new Date()),
        fileBase: `areazips-zips-in-${r.answer.county.fips}`,
        copyText: (tbl) => tbl.rows.map((row) => row[0]).join(", "),
        noun: "ZIP code",
        toast,
      }),
      ...shared,
    };
  } else {
    handlers = {
      "copy-result": () =>
        r
          ? copyWithToast(
              countyResultText(r.record.zip, r.record.state, r.answer),
              "Result copied",
            )
          : "Nothing to copy yet.",
      ...shared,
    };
  }
  return useExportActions(handlers, toast);
}
