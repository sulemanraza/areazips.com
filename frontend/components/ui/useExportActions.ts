"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PngOptions } from "@/lib/map/png-layout";
import type { ExportAction } from "./ExportBar";

/** "working" while a file is made; tests and the button state read it. */
export type ExportStatus = "idle" | "working" | "done" | "error";

/** Does one export; returns the toast text ("" = no toast). Map PNG gets its options. */
export type ExportHandler = (png?: PngOptions) => Promise<string> | string;
export type ExportHandlers = Partial<Record<ExportAction, ExportHandler>>;

/**
 * Runs a tool's export / share actions with one status and one error message.
 * `handlers` may change every render (they read the current result); the
 * actions offered are the keys of `handlers`.
 */
export function useExportActions(
  handlers: ExportHandlers,
  toast: (text: string) => void,
) {
  const [state, setState] = useState<{
    kind: ExportAction | null;
    status: ExportStatus;
  }>({ kind: null, status: "idle" });
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  const run = useCallback(
    async (kind: ExportAction, png?: PngOptions) => {
      const handler = latest.current[kind];
      if (!handler) return;
      setState({ kind, status: "working" });
      try {
        const message = await handler(png);
        if (message) toast(message);
        setState({ kind, status: "done" });
      } catch {
        setState({ kind, status: "error" });
        toast("Sorry, that export failed. Please try again.");
      }
    },
    [toast],
  );
  const keys = Object.keys(handlers).sort().join(",");
  const actions = useMemo(
    () => (keys ? (keys.split(",") as ExportAction[]) : []),
    [keys],
  );
  return { run, actions, ...state };
}

export type ExportActions = ReturnType<typeof useExportActions>;
