"use client";

import {
  ExportBar as SharedExportBar,
  type ExportAction,
} from "@/components/ui/ExportBar";
import type { PngOptions } from "@/lib/map/png-layout";
import { GOOGLE_ADS_PASTE_LIMIT } from "@/lib/site";
import { formatCount } from "@/lib/search/totals";
import type { ExportKind, ExportStatus } from "./useExports";

type Props = {
  /** Which tab the file exports use ("Area ZIPs" / "PO Box & unique"). */
  tabLabel: string;
  kind: ExportKind | null;
  status: ExportStatus;
  /** Next Google Ads paste batch (0-based) and how many there are. */
  googleBatch: { next: number; total: number };
  onExport: (kind: ExportKind, png?: PngOptions) => void;
  onShare: () => void;
};

/** The radius tool's buttons (the shared bar shows them in its fixed order). */
const ACTIONS: readonly ExportAction[] = [
  "xlsx",
  "csv",
  "comma",
  "lines",
  "google-ads",
  "meta-ads",
  "kml",
  "geojson",
  "png",
  "share",
];

/** Radius exports in the shared export bar, with the Google Ads batch label. */
export function ExportBar({
  tabLabel,
  kind,
  status,
  googleBatch,
  onExport,
  onShare,
}: Props) {
  const batched = googleBatch.total > 1;
  return (
    <SharedExportBar
      exports={{
        actions: ACTIONS,
        // Every action but "share" is an ExportKind of useExports.
        run: (a, png) =>
          a === "share" ? onShare() : onExport(a as ExportKind, png),
        status,
        kind,
      }}
      label="Export these ZIP codes"
      labels={
        batched
          ? {
              "google-ads": `Copy batch ${googleBatch.next + 1} of ${googleBatch.total}`,
            }
          : undefined
      }
      notes={
        <>
          <p className="exports-note">
            Exports: {tabLabel}, without removed ZIPs. Ad lists never include PO
            Box ZIPs.
          </p>
          {batched ? (
            <p className="exports-note" data-ads-batches={googleBatch.total}>
              Google Ads takes {formatCount(GOOGLE_ADS_PASTE_LIMIT)} ZIPs per
              paste, so they are copied in {googleBatch.total} batches: copy,
              paste, then copy the next batch.
            </p>
          ) : null}
        </>
      }
    />
  );
}
