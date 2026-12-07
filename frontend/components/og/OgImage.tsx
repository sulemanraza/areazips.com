/**
 * Open Graph image template (1200×630, green brand), drawn at build time
 * with next/og. Not a page component: inline styles are how next/og works,
 * and its colors are fixed (an image has no light / dark theme). Values follow
 * resources/design/tokens-green.json.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { OgText } from "@/lib/og/og-pages";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 } as const;

const C = {
  bg: "#047857",
  bgDeep: "#064E3B",
  white: "#FFFFFF",
  soft: "#D1FAE5",
  mint: "#A7F3D0",
  hover: "#6EE7B7",
  line: "#059669",
  card: "#ECFDF5",
  yellow: "#FBBF24",
  amber: "#F59E0B",
};

// Static OFL fonts (assets/fonts): next/og reads TTF, not the site's woff2 files.
function font(file: string): Buffer {
  return readFileSync(join(process.cwd(), "assets", "fonts", file));
}

/* A small, made-up patch of ZIP-like shapes: a 4 × 4 point grid, 3 × 3 cells. */
const GRID = [
  [20, 30, 140, 20, 255, 40, 380, 25],
  [30, 145, 150, 130, 265, 160, 375, 140],
  [15, 265, 135, 250, 250, 275, 385, 255],
  [25, 380, 145, 370, 260, 385, 378, 375],
];
const pt = (r: number, c: number) => `${GRID[r][c * 2]},${GRID[r][c * 2 + 1]}`;
const CELLS = [0, 1, 2].flatMap((r) =>
  [0, 1, 2].map((c) => ({
    key: `${r}${c}`,
    points: `${pt(r, c)} ${pt(r, c + 1)} ${pt(r + 1, c + 1)} ${pt(r + 1, c)}`,
    fill: r === 1 && c === 1 ? C.hover : r === 1 || c === 1 ? C.mint : C.white,
  })),
);

function MapShape() {
  return (
    <svg width="400" height="400" viewBox="0 0 400 400">
      {CELLS.map((cell) => (
        <polygon
          key={cell.key}
          points={cell.points}
          fill={cell.fill}
          stroke={C.line}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ))}
      <circle
        cx="200"
        cy="205"
        r="128"
        fill="none"
        stroke={C.bg}
        strokeWidth="5"
        strokeDasharray="14 10"
      />
      <circle
        cx="200"
        cy="205"
        r="15"
        fill={C.amber}
        stroke="#fff"
        strokeWidth="5"
      />
    </svg>
  );
}

function LogoRow() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <svg width="64" height="64" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="14" fill={C.white} />
        <path d="M11 54 L27 10 H37 L53 54 H43 L32 22 L21 54 Z" fill={C.bg} />
        <circle cx="32" cy="42" r="6.5" fill={C.yellow} />
      </svg>
      <div style={{ fontSize: 40, fontWeight: 800, color: C.white }}>
        {SITE_NAME}
      </div>
    </div>
  );
}

/** One OG image as a PNG response. */
export function renderOgImage({ title, line }: OgText): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: `linear-gradient(135deg, ${C.bg} 0%, ${C.bgDeep} 100%)`,
        fontFamily: "Jakarta",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: "100%",
          width: 620,
        }}
      >
        <LogoRow />
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              fontSize: title.length > 24 ? 60 : 70,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              color: C.white,
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: 30, fontWeight: 600, color: C.soft }}>
            {line}
          </div>
        </div>
        <div style={{ fontSize: 26, fontWeight: 600, color: C.mint }}>
          {new URL(SITE_URL).host}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          padding: 20,
          borderRadius: 28,
          background: C.card,
        }}
      >
        <MapShape />
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        {
          name: "Jakarta",
          data: font("PlusJakartaSans-ExtraBold.ttf"),
          weight: 800,
        },
        {
          name: "Jakarta",
          data: font("PlusJakartaSans-SemiBold.ttf"),
          weight: 600,
        },
      ],
    },
  );
}
