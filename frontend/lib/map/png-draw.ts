/**
 * Canvas parts of the map PNG around the map picture: title band, map key,
 * footer (logo + "Map by AreaZips" left; data line + QR code to the share
 * link right). Browser only; loaded with map-png.ts on click.
 */

import { encode } from "uqr";
import { cssVars } from "@/lib/ui/browser-prefs";
import { fitText, type PngLayout } from "./png-layout";

/** Map key as read from the page (colors already resolved). */
export type PngLegend = {
  title: string;
  items: { label: string; color: string; shape: "dot" | "square" | "swatch" }[];
};

/** One short credits line (SR 2026-12-06) and the must-show shapes note. */
export const PNG_DATA_LINE = "Data: US Census, HUD, GeoNames (CC BY 4.0)";
export const PNG_SHAPES_LINE =
  "Map shapes: Census ZCTAs, not USPS delivery areas.";

type Ctx = CanvasRenderingContext2D;
const fontFamily = () => getComputedStyle(document.body).fontFamily;

/** Title band above the map. */
export function drawTitle(ctx: Ctx, L: PngLayout, title: string) {
  if (!L.top) return;
  const c = cssVars();
  const u = L.unit;
  ctx.fillStyle = c("--surface-raised");
  ctx.fillRect(0, 0, L.width, L.top);
  ctx.fillStyle = c("--line");
  ctx.fillRect(0, L.top - 1, L.width, 1);
  ctx.fillStyle = c("--ink");
  ctx.font = `800 ${Math.round(40 * u)}px ${fontFamily()}`;
  ctx.textBaseline = "middle";
  const max = L.width - 56 * u;
  ctx.fillText(
    fitText(title.trim(), max, (t) => ctx.measureText(t).width),
    28 * u,
    L.top / 2,
  );
  ctx.textBaseline = "alphabetic";
}

/** Map key in the top-right corner of the map. */
export function drawLegend(ctx: Ctx, L: PngLayout, legend: PngLegend) {
  if (!legend.items.length) return;
  const c = cssVars();
  const u = L.unit;
  const font = fontFamily();
  const row = 30 * u;
  const pad = 16 * u;
  ctx.font = `600 ${Math.round(20 * u)}px ${font}`;
  const textW = Math.max(
    ...legend.items.map((i) => ctx.measureText(i.label).width),
    ctx.measureText(legend.title).width,
  );
  const w = Math.min(L.width * 0.45, textW + 2 * pad + 32 * u);
  const h = pad * 2 + row * (legend.items.length + 1);
  const x = L.width - w - 20 * u;
  const y = L.top + 20 * u;
  ctx.fillStyle = c("--surface-raised");
  ctx.strokeStyle = c("--line");
  ctx.lineWidth = Math.max(1, u);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10 * u);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c("--ink");
  ctx.font = `800 ${Math.round(20 * u)}px ${font}`;
  ctx.fillText(legend.title, x + pad, y + pad + 20 * u);
  ctx.font = `600 ${Math.round(19 * u)}px ${font}`;
  legend.items.forEach((it, i) => {
    const cy = y + pad + row * (i + 1) + row / 2;
    ctx.fillStyle = it.color;
    const s = 16 * u;
    if (it.shape === "dot") {
      ctx.beginPath();
      ctx.arc(x + pad + s / 2, cy, s / 2, 0, 2 * Math.PI);
      ctx.fill();
    } else ctx.fillRect(x + pad, cy - s / 2, s, s);
    ctx.fillStyle = c("--ink");
    const max = w - 2 * pad - 28 * u;
    ctx.fillText(
      fitText(it.label, max, (t) => ctx.measureText(t).width),
      x + pad + 28 * u,
      cy + 7 * u,
    );
  });
}

/** QR code (black on white, quiet zone) with its top-left corner at (x, y). */
function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number) {
  const qr = encode(text, { ecc: "M", border: 2 });
  const cell = size / qr.size;
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#000";
  qr.data.forEach((line, r) =>
    line.forEach((on, col) => {
      // Cells overlap by a hair so no seams show between them.
      if (on)
        ctx.fillRect(x + col * cell, y + r * cell, cell + 0.5, cell + 0.5);
    }),
  );
}

/** Footer: logo + "Map by AreaZips" + summary left; data lines + QR right. */
export function drawFooter(
  ctx: Ctx,
  L: PngLayout,
  info: { summary: string; shareUrl: string; icon: HTMLImageElement | null },
) {
  const c = cssVars();
  const u = L.unit;
  const font = fontFamily();
  const top = L.top + L.mapH;
  ctx.fillStyle = c("--surface-raised");
  ctx.fillRect(0, top, L.width, L.footer);
  ctx.fillStyle = c("--line");
  ctx.fillRect(0, top, L.width, Math.max(1, u));
  const pad = 24 * u;
  const qr = L.footer - 2 * 14 * u;
  drawQr(ctx, info.shareUrl, L.width - pad - qr, top + 14 * u, qr);
  const icon = 56 * u;
  if (info.icon) ctx.drawImage(info.icon, pad, top + 20 * u, icon, icon);
  const textX = pad + icon + 16 * u;
  const rightX = L.width - pad - qr - 20 * u;
  ctx.fillStyle = c("--ink");
  ctx.font = `800 ${Math.round(28 * u)}px ${font}`;
  ctx.fillText("Map by AreaZips", textX, top + 50 * u);
  ctx.font = `600 ${Math.round(19 * u)}px ${font}`;
  ctx.textAlign = "right";
  ctx.fillStyle = c("--ink-muted");
  ctx.fillText(PNG_DATA_LINE, rightX, top + 50 * u);
  ctx.font = `${Math.round(16 * u)}px ${font}`;
  ctx.fillText(PNG_SHAPES_LINE, rightX, top + 78 * u);
  const dataW = ctx.measureText(PNG_SHAPES_LINE).width;
  ctx.textAlign = "left";
  ctx.fillStyle = c("--ink-muted");
  ctx.font = `600 ${Math.round(18 * u)}px ${font}`;
  const room = rightX - dataW - 24 * u - textX;
  ctx.fillText(
    fitText(info.summary, room, (t) => ctx.measureText(t).width),
    textX,
    top + 80 * u,
  );
  ctx.fillStyle = c("--brand");
  ctx.font = `700 ${Math.round(17 * u)}px ${font}`;
  ctx.fillText("areazips.com", textX, top + 106 * u);
}
