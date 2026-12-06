/**
 * PNG picture of the SVG map as the user sees it, with a footer band:
 * AreaZips mark, "Map by AreaZips", a summary line and the data credits.
 * Browser only (canvas); runs on click.
 */

import { drawFooter, drawLegend, drawTitle, type PngLegend } from "./png-draw";
import type { ViewBox } from "./map-view";
import { fitViewBox, pngLayout, type PngOptions } from "./png-layout";

/** CSS properties the SVG needs once it leaves the page's stylesheet. */
const PAINT_PROPS = [
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-linejoin",
  "opacity",
  "paint-order",
  "font-family",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "vector-effect",
  "display",
] as const;

/** Copy of the SVG with every color written on the elements (the image has no CSS). */
function standaloneSvg(
  svg: SVGSVGElement,
  width: number,
  height: number,
  fit?: (aspect: number) => ViewBox | null,
): string {
  const vb = svg.viewBox.baseVal;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const from = svg.querySelectorAll<SVGElement>("*");
  const to = clone.querySelectorAll<SVGElement>("*");
  from.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const style = PAINT_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(
      ";",
    );
    to[i].setAttribute("style", style);
  });
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  // Bulk results: every result fitted to the picture's shape. Otherwise the
  // same middle, more map at the sides (never less than on screen).
  const box =
    fit?.(width / height) ??
    fitViewBox([vb.x, vb.y, vb.width, vb.height], width / height);
  clone.setAttribute("viewBox", box.map((n) => n.toFixed(2)).join(" "));
  clone.removeAttribute("class");
  return new XMLSerializer().serializeToString(clone);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("map image failed"));
    img.src = src;
  });
}

/** The brand "A" monogram (same file as the favicon). */
const ICON_URL = "/icon.svg";

/** What the picture shows besides the map. */
export type PngInfo = {
  options: PngOptions;
  /** One line about the result, e.g. "135 ZIP codes within 10 mi of 77002". */
  summary: string;
  /** Link the QR code opens (the share link of this view). */
  shareUrl: string;
  /** Map key read from the page, or null. */
  legend: PngLegend | null;
  /** Bulk results: the view with every result for a picture shape. */
  box?: (aspect: number) => ViewBox | null;
};

/** Render the map plus title, key and footer to a PNG Blob (sizes: png-layout.ts). */
export async function mapToPng(
  svg: SVGSVGElement,
  info: PngInfo,
): Promise<Blob> {
  const screen = svg.getBoundingClientRect();
  const L = pngLayout(info.options, { w: screen.width, h: screen.height });
  const canvas = document.createElement("canvas");
  canvas.width = L.width;
  canvas.height = L.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const svgText = standaloneSvg(svg, L.width, L.mapH, info.box);
  // Map picture, logo and fonts are independent: wait for them together.
  const [img, icon] = await Promise.all([
    loadImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`,
    ),
    loadImage(ICON_URL).catch(() => null),
    document.fonts.ready,
  ]);
  ctx.fillStyle = getComputedStyle(svg.parentElement ?? svg).backgroundColor;
  ctx.fillRect(0, L.top, L.width, L.mapH);
  ctx.drawImage(img, 0, L.top, L.width, L.mapH);
  drawTitle(ctx, L, info.options.title);
  if (info.options.legend && info.legend) drawLegend(ctx, L, info.legend);
  drawFooter(ctx, L, { summary: info.summary, shareUrl: info.shareUrl, icon });
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("png failed"))),
      "image/png",
    ),
  );
}
