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
import { distanceExportTable } from "@/lib/exports/distance-export";
import { bulkHash } from "@/lib/search/bulk-link";
import { formatCount } from "@/lib/search/totals";
import { resultText } from "./DistanceResult";
import type { DistanceTool } from "./useDistanceTool";

const FILE_BASE = "areazips-distances";

/** This page's link with a hash (the bulk list travels in the hash). */
const pageLink = (hash: string) =>
  `${window.location.origin}${window.location.pathname}${hash}`;

/**
 * Exports of the distance tool. One pair: "Copy result", map picture, link.
 * Bulk: Excel / CSV / copy of the table, map picture, link with the list.
 */
export function useDistanceExports(
  t: DistanceTool,
  mapRef: RefObject<ZipMapHandle | null>,
  toast: (text: string) => void,
) {
  const ok = (t.bulk?.rows ?? []).filter((r) => r.miles !== null).length;
  const shared: ExportHandlers = {
    png: pngHandler(
      mapRef,
      () =>
        t.mode === "single" && t.single
          ? resultText(t.single.from, t.single.to).replace(/ Source:.*/, "")
          : `${formatCount(ok)} straight-line distances`,
      FILE_BASE,
      toast,
    ),
    share: shareHandler(() => {
      if (t.mode === "single") return window.location.href;
      const hash = bulkHash(t.bulkText, t.bulkFrom);
      return hash ? pageLink(hash) : null;
    }),
  };
  const single = t.single;
  const handlers: ExportHandlers =
    t.mode === "single"
      ? {
          "copy-result": () =>
            single
              ? copyWithToast(
                  resultText(single.from, single.to),
                  "Result copied",
                )
              : "Nothing to copy yet.",
          ...shared,
        }
      : {
          ...tableHandlers({
            table: () => distanceExportTable(t.bulk?.rows ?? [], new Date()),
            fileBase: FILE_BASE,
            noun: "distance",
            toast,
          }),
          ...shared,
        };
  return useExportActions(handlers, toast);
}
