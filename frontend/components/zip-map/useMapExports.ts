"use client";

import type { RefObject } from "react";
import type { ZipMapHandle } from "@/components/map/ZipMap";
import {
  copyWithToast,
  pngHandler,
  shareHandler,
  tableHandlers,
} from "@/components/ui/exportHandlers";
import { useExportActions } from "@/components/ui/useExportActions";
import { downloadFile, MIME } from "@/lib/exports/download";
import { itemsToGeoJson, itemsToKml } from "@/lib/exports/export-geo";
import type { ShapeLookup } from "@/lib/exports/export-rows";
import { googleAdsLines } from "@/lib/exports/export-text";
import {
  areaZips,
  MAP_EXPORT_HEADER,
  MAP_EXPORT_WIDTHS,
  mapExportCells,
  mapExportFileBase,
  mapExportNotes,
  mapGeoItem,
  sortByZip,
} from "@/lib/exports/map-export";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";
import { GOOGLE_ADS_PASTE_LIMIT } from "@/lib/site";

type Args = {
  inView: readonly ZipRecord[];
  shapes: ShapeLookup;
  /** Lowercase state code, or null for the whole US. */
  state: string | null;
  stateName: string;
  stateNames: Readonly<Record<string, string>>;
  acsLabel: string;
  mapRef: RefObject<ZipMapHandle | null>;
  toast: (message: string) => void;
};

const zips = (n: number) => `${formatCount(n)} ZIP code${n === 1 ? "" : "s"}`;

/** Every export of the ZIPs in view (the "ZIPs in view" tab), plus picture and link. */
export function useMapExports(a: Args) {
  const fileBase = mapExportFileBase(a.state);
  const list = () => sortByZip(a.inView);
  const ads = () => areaZips(list());
  const where = `${a.stateName || "United States"}, the part of the map on screen`;
  return useExportActions(
    {
      ...tableHandlers({
        table: () => ({
          header: MAP_EXPORT_HEADER,
          rows: list().map(mapExportCells),
          notes: mapExportNotes(where, a.acsLabel, new Date()),
          widths: MAP_EXPORT_WIDTHS,
        }),
        fileBase,
        copyText: (t) => t.rows.map((r) => r[0]).join(", "),
        noun: "ZIP code",
        toast: a.toast,
      }),
      "google-ads": () => {
        // Google takes GOOGLE_ADS_PASTE_LIMIT per paste; zoom in for fewer ZIPs.
        const rows = ads().slice(0, GOOGLE_ADS_PASTE_LIMIT);
        if (!rows.length) return "No area ZIP codes to copy.";
        const name = (code: string) => a.stateNames[code.toLowerCase()] ?? code;
        return copyWithToast(
          googleAdsLines(rows, name),
          `Copied ${zips(rows.length)} for Google Ads.`,
        );
      },
      "meta-ads": () => {
        const rows = ads();
        if (!rows.length) return "No area ZIP codes to copy.";
        return copyWithToast(
          rows.map((z) => z.zip).join("\n"),
          `Copied ${zips(rows.length)} for Meta Ads.`,
        );
      },
      kml: () => {
        if (!a.inView.length) return "Nothing to export yet.";
        const name = `${fileBase}.kml`;
        const text = itemsToKml(list().map(mapGeoItem), a.shapes, name);
        downloadFile(name, text, MIME.kml);
        return `KML saved: ${zips(a.inView.length)}`;
      },
      geojson: () => {
        if (!a.inView.length) return "Nothing to export yet.";
        const text = itemsToGeoJson(list().map(mapGeoItem), a.shapes);
        downloadFile(`${fileBase}.geojson`, text, MIME.geojson);
        return `GeoJSON saved: ${zips(a.inView.length)}`;
      },
      png: pngHandler({
        map: a.mapRef,
        summary: () => `${zips(a.inView.length)} in view · ${where}`,
        fileBase,
        toast: a.toast,
        shareUrl: () => window.location.href,
      }),
      share: shareHandler(() => window.location.href),
    },
    a.toast,
  );
}
