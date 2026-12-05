"""Make the AreaZips favicon set from the "A" monogram (variant 1, Classic dot).

Source of truth: resources/design/favicon-a.svg (64x64 grid). The shapes are
redrawn here with Pillow so no SVG renderer is needed.

Run from the repo root:  python resources/scripts/make_icons.py
Writes:
  frontend/app/icon.svg, frontend/app/favicon.ico (16/32/48), frontend/app/apple-icon.png (180)
  frontend/public/icon-192.png, icon-512.png, icon-maskable-512.png
"""

from pathlib import Path
import shutil

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SOURCE_SVG = ROOT / "resources" / "design" / "favicon-a.svg"
APP = ROOT / "frontend" / "app"
PUBLIC = ROOT / "frontend" / "public"

GREEN = "#047857"
WHITE = "#FFFFFF"
YELLOW = "#FBBF24"

# Shapes on the 64x64 grid of favicon-a.svg.
A_POLYGON = [(11, 54), (27, 10), (37, 10), (53, 54), (43, 54), (32, 22), (21, 54)]
DOT_CENTER, DOT_RADIUS = (32, 42), 6.5
CORNER_RADIUS = 14
SUPERSAMPLE = 4  # draw big, then shrink, for smooth edges


def draw_mark(size: int, rounded: bool, glyph_scale: float = 1.0) -> Image.Image:
    """Draw the mark at `size` px. glyph_scale < 1 shrinks the A toward the center."""
    big = size * SUPERSAMPLE
    unit = big / 64
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    if rounded:
        draw.rounded_rectangle([0, 0, big - 1, big - 1], radius=CORNER_RADIUS * unit, fill=GREEN)
    else:
        draw.rectangle([0, 0, big - 1, big - 1], fill=GREEN)

    def place(x: float, y: float) -> tuple[float, float]:
        return ((32 + (x - 32) * glyph_scale) * unit, (32 + (y - 32) * glyph_scale) * unit)

    draw.polygon([place(x, y) for x, y in A_POLYGON], fill=WHITE)
    cx, cy = place(*DOT_CENTER)
    r = DOT_RADIUS * glyph_scale * unit
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=YELLOW)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    shutil.copyfile(SOURCE_SVG, APP / "icon.svg")

    draw_mark(256, rounded=True).save(
        APP / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)]
    )
    # Apple and maskable icons are full squares: the system applies its own mask.
    draw_mark(180, rounded=False).save(APP / "apple-icon.png", optimize=True)
    draw_mark(192, rounded=True).save(PUBLIC / "icon-192.png", optimize=True)
    draw_mark(512, rounded=True).save(PUBLIC / "icon-512.png", optimize=True)
    # Maskable: keep the A inside the central 80% safe zone.
    draw_mark(512, rounded=False, glyph_scale=0.78).save(
        PUBLIC / "icon-maskable-512.png", optimize=True
    )
    print("Icons written to frontend/app and frontend/public")


if __name__ == "__main__":
    main()
