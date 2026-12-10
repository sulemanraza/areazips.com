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
import { COUNTRY } from "@/lib/data/country";
import { distanceExportTable } from "@/lib/exports/distance-export";
import { bulkHash, pageLink } from "@/lib/search/bulk-link";
import { formatCount } from "@/lib/search/totals";
import { resultText } from "./DistanceResult";
import type { DistanceTool } from "./useDistanceTool";

const FILE_BASE = "areazips-distances";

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
  const shareUrl = () => {
    if (t.mode === "single") return window.location.href;
    const hash = bulkHash(t.bulkText, t.bulkFrom);
    // Keep u=km like the single link (GUI audit #15): a km table opens in km.
    const unit = t.unit === COUNTRY.defaultUnit ? "" : `?u=${t.unit}`;
    return hash ? pageLink(`${unit}${hash}`) : null;
  };
  const shared: ExportHandlers = {
    png: pngHandler({
      map: mapRef,
      summary: () =>
        t.mode === "single" && t.single
          ? resultText(t.single.from, t.single.to).replace(/ Source:.*/, "")
          : `${formatCount(ok)} straight-line distances`,
      fileBase: FILE_BASE,
      toast,
      shareUrl,
      fitAll: t.mode === "bulk",
    }),
    share: shareHandler(shareUrl),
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
