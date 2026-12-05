/**
 * PNG picture of the SVG map as the user sees it, with a footer band:
 * AreaZips mark, "Map by AreaZips", a summary line and the data credits.
 * Browser only (canvas); runs on click.
 */

/** Width of the picture in pixels; the height follows the map's shape. */
const PNG_WIDTH = 1600;
const FOOTER_HEIGHT = 96;
/** Taller or flatter maps are clamped so the picture stays a normal shape. */
const MIN_ASPECT = 0.5;
const MAX_ASPECT = 1.25;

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
  "vector-effect",
  "display",
] as const;

export const PNG_CREDITS =
  "Shapes: Census 2020 ZCTAs, not official USPS delivery areas. Data: US Census Bureau, HUD, GeoNames (CC BY 4.0).";

/** Copy of the SVG with every color written on the elements (the image has no CSS). */
function standaloneSvg(
  svg: SVGSVGElement,
  width: number,
  height: number,
): string {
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
const ICON_SIZE = 48;

/** Footer band: mark, brand, summary and credits, in the page's colors. */
function drawFooter(
  ctx: CanvasRenderingContext2D,
  top: number,
  summary: string,
  icon: HTMLImageElement | null,
) {
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const font = getComputedStyle(document.body).fontFamily;
  ctx.fillStyle = color("--surface-raised");
  ctx.fillRect(0, top, PNG_WIDTH, FOOTER_HEIGHT);
  ctx.fillStyle = color("--line");
  ctx.fillRect(0, top, PNG_WIDTH, 1);
  if (icon) ctx.drawImage(icon, 28, top + 24, ICON_SIZE, ICON_SIZE);
  ctx.fillStyle = color("--ink");
  ctx.font = `800 26px ${font}`;
  ctx.fillText("Map by AreaZips", 92, top + 44);
  ctx.fillStyle = color("--brand");
  ctx.font = `700 18px ${font}`;
  ctx.fillText("areazips.com", 92, top + 70);
  ctx.fillStyle = color("--ink-muted");
  ctx.font = `600 18px ${font}`;
  ctx.textAlign = "right";
  ctx.fillText(summary, PNG_WIDTH - 28, top + 44);
  ctx.font = `14px ${font}`;
  ctx.fillText(PNG_CREDITS, PNG_WIDTH - 28, top + 70);
  ctx.textAlign = "left";
}

/** Render the map (current view) plus footer to a PNG Blob. */
export async function mapToPng(
  svg: SVGSVGElement,
  summary: string,
): Promise<Blob> {
  const box = svg.getBoundingClientRect();
  const aspect = Math.min(
    MAX_ASPECT,
    Math.max(MIN_ASPECT, box.height / box.width || 0.6),
  );
  const mapH = Math.round(PNG_WIDTH * aspect);
  const canvas = document.createElement("canvas");
  canvas.width = PNG_WIDTH;
  canvas.height = mapH + FOOTER_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const svgText = standaloneSvg(svg, PNG_WIDTH, mapH);
  const img = await loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`,
  );
  ctx.fillStyle = getComputedStyle(svg.parentElement ?? svg).backgroundColor;
  ctx.fillRect(0, 0, PNG_WIDTH, mapH);
  ctx.drawImage(img, 0, 0, PNG_WIDTH, mapH);
  const icon = await loadImage(ICON_URL).catch(() => null);
  await document.fonts.ready;
  drawFooter(ctx, mapH, summary, icon);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("png failed"))),
      "image/png",
    ),
  );
}
