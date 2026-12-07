/**
 * The one way to send analytics (tracking plan: resources/docs/HANDOFF.md).
 * Every parameter is a fixed word or a small number: never a typed ZIP, city
 * name, coordinate, title or anything personal. No-op when GA is off or
 * analytics storage is denied.
 */

import type { ExportAction } from "@/components/ui/ExportBar";
import type { PngSize } from "@/lib/map/png-layout";
import type { InclusionMode } from "@/lib/search/inclusion";
import { analyticsAllowed, gtagFn, optedOut } from "./consent-state";

export type ToolName =
  "radius" | "zip_map" | "distance" | "county" | "location";
export type LinesBucket = "1-10" | "11-100" | "101-1000";

/** Event name → its parameters. */
export type AnalyticsEvents = {
  tool_search: {
    tool: ToolName;
    mode: InclusionMode | "search" | "state" | "single";
    rings?: number;
    centers?: number;
  };
  export: { tool: ToolName; format: Exclude<ExportAction, "png" | "share"> };
  png_download: { tool: ToolName; size: PngSize };
  share_link: { tool: ToolName };
  street_map: { tool: ToolName; on: boolean };
  bulk_run: { tool: ToolName; lines_bucket: LinesBucket };
  near_me: { result: "granted" | "denied" };
  location_filter: {
    page_type: "state" | "city";
    filter: "search" | "type" | "county";
  };
};

/** 5+ digits in a row (a ZIP) or a decimal with 3+ places (a coordinate). */
const UNSAFE = /\d{5}|\d\.\d{3}/;

/** Safety net under the types: drop the event if a value looks like a ZIP or a coordinate. */
export function safeParams(params: Record<string, unknown>): boolean {
  return Object.values(params).every(
    (v) =>
      typeof v === "boolean" ||
      (typeof v === "number" && Number.isInteger(v) && Math.abs(v) < 10_000) ||
      (typeof v === "string" && v.length <= 40 && !UNSAFE.test(v)),
  );
}

/** Send one event (no-op when GA is off, denied, or a value looks unsafe). */
export function track<K extends keyof AnalyticsEvents>(
  name: K,
  params: AnalyticsEvents[K],
): void {
  if (!analyticsAllowed() || !safeParams(params)) return;
  gtagFn()?.("event", name, params);
}

/** "1-10" | "11-100" | "101-1000" for a bulk list (lists stop at 1,000 lines). */
export function linesBucket(lines: number): LinesBucket {
  return lines <= 10 ? "1-10" : lines <= 100 ? "11-100" : "101-1000";
}

/** Non-empty lines of a pasted list. */
export function countLines(text: string): number {
  return text.split(/\r?\n/).filter((l) => l.trim()).length;
}

/** Tool box ids (PanelLayout id) → tool name. */
const TOOL_BY_BOX: Readonly<Record<string, ToolName>> = {
  tool: "radius",
  "map-tool": "zip_map",
  "dist-tool": "distance",
  "county-tool": "county",
  "loc-tool": "location",
};

/** The tool an element sits in (shared buttons: export bar, street map). */
export function toolOf(el: Element | null): ToolName | null {
  const box = el?.closest("[data-tool]");
  return box ? (TOOL_BY_BOX[box.id] ?? null) : null;
}

/** A URL without query string and hash (they can hold typed ZIPs). */
export function cleanUrl(href: string): string {
  try {
    const u = new URL(href);
    return `${u.origin}${u.pathname}`;
  } catch {
    return "";
  }
}

/**
 * Page view after a client-side page change (the first one comes with GA's
 * config). Same clean location as public/js/consent-init.js sets on load.
 */
export function trackPageView(previous: string): void {
  const g = gtagFn();
  // After an opt-out nothing is sent (no cookieless ping either).
  if (!g || optedOut()) return;
  g("set", {
    page_location: cleanUrl(location.href),
    page_referrer: cleanUrl(previous),
    page_title: document.title,
  });
  g("event", "page_view");
}
