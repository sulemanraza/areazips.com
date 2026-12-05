/** MIME types of the files the tools offer for download. */
export const MIME = {
  csv: "text/csv;charset=utf-8",
  kml: "application/vnd.google-earth.kml+xml",
  geojson: "application/geo+json",
  png: "image/png",
} as const;

/** How long the temporary blob: URL lives after the click (the browser has copied it by then). */
const REVOKE_AFTER_MS = 1000;

/** Save a file in the browser (no server): a temporary link to a Blob, clicked once. */
export function downloadFile(
  name: string,
  data: Blob | string,
  type = "",
): void {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.hidden = true;
  document.body.append(a);
  a.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, REVOKE_AFTER_MS);
}
