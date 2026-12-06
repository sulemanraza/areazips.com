/**
 * Small drawing helpers shared by the street map's layer files (streetLayers,
 * streetLines): icon resolution, label font, canvas icons.
 */

/** Icons are drawn at 2× for sharp edges on high-DPI screens. */
export const ICON_RATIO = 2;
/** Fonts on the OpenFreeMap glyph server (both styles). */
export const LABEL_FONT = ["Noto Sans Bold"];

/** An icon drawn on a canvas at ICON_RATIO (add it with pixelRatio: ICON_RATIO). */
export function drawIcon(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = w * ICON_RATIO;
  canvas.height = h * ICON_RATIO;
  const ctx = canvas.getContext("2d")!; // 2D canvas always exists in browsers that run MapLibre
  ctx.scale(ICON_RATIO, ICON_RATIO);
  paint(ctx);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
