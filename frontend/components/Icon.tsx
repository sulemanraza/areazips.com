// AreaZips icon family. 24x24, 2px stroke, currentColor. Lucide-based icons are ISC licensed (see components/LICENSE-lucide.txt).
import type { SVGProps } from "react";

const paths = {
  menu: (
    <>
      <line x1="4" x2="20" y1="12" y2="12" />{" "}
      <line x1="4" x2="20" y1="6" y2="6" />{" "}
      <line x1="4" x2="20" y1="18" y2="18" />
    </>
  ),
  close: (
    <>
      <path d="M18 6 6 18" /> <path d="m6 6 12 12" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" /> <path d="m21 21-4.3-4.3" />
    </>
  ),
  "chevron-down": (
    <>
      <path d="m6 9 6 6 6-6" />
    </>
  ),
  "chevron-up": (
    <>
      <path d="m18 15-6-6-6 6" />
    </>
  ),
  "chevron-right": (
    <>
      <path d="m9 18 6-6-6-6" />
    </>
  ),
  "chevron-left": (
    <>
      <path d="m15 18-6-6 6-6" />
    </>
  ),
  "arrow-right": (
    <>
      <path d="M5 12h14" /> <path d="m12 5 7 7-7 7" />
    </>
  ),
  "arrow-up": (
    <>
      <path d="m5 12 7-7 7 7" /> <path d="M12 19V5" />
    </>
  ),
  "external-link": (
    <>
      <path d="M15 3h6v6" /> <path d="M10 14 21 3" />{" "}
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  home: (
    <>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />{" "}
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" /> <path d="M12 2v2" />{" "}
      <path d="M12 20v2" /> <path d="m4.93 4.93 1.41 1.41" />{" "}
      <path d="m17.66 17.66 1.41 1.41" /> <path d="M2 12h2" />{" "}
      <path d="M20 12h2" /> <path d="m6.34 17.66-1.41 1.41" />{" "}
      <path d="m19.07 4.93-1.41 1.41" />
    </>
  ),
  moon: (
    <>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </>
  ),
  skip: (
    <>
      <polyline points="15 10 20 15 15 20" />{" "}
      <path d="M4 4v7a4 4 0 0 0 4 4h12" />
    </>
  ),
  radius: (
    <>
      <circle cx="12" cy="12" r="9" strokeDasharray="2.6 3.2" />
      <path d="M12 12 18.4 5.6" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </>
  ),
  "center-pin": (
    <>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3.5" />
      <circle cx="12" cy="10" r="1" fill="currentColor" />
    </>
  ),
  "multi-center": (
    <>
      <circle cx="8.5" cy="9.5" r="6.5" />
      <circle cx="15.5" cy="14.5" r="6.5" />
      <circle cx="8.5" cy="9.5" r="1" fill="currentColor" />
      <circle cx="15.5" cy="14.5" r="1" fill="currentColor" />
    </>
  ),
  "my-location": (
    <>
      <line x1="2" x2="5" y1="12" y2="12" />{" "}
      <line x1="19" x2="22" y1="12" y2="12" />{" "}
      <line x1="12" x2="12" y1="2" y2="5" />{" "}
      <line x1="12" x2="12" y1="19" y2="22" /> <circle cx="12" cy="12" r="7" />{" "}
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  crosshair: (
    <>
      <circle cx="12" cy="12" r="10" /> <line x1="22" x2="18" y1="12" y2="12" />{" "}
      <line x1="6" x2="2" y1="12" y2="12" />{" "}
      <line x1="12" x2="12" y1="6" y2="2" />{" "}
      <line x1="12" x2="12" y1="22" y2="18" />
    </>
  ),
  add: (
    <>
      <path d="M5 12h14" /> <path d="M12 5v14" />
    </>
  ),
  remove: (
    <>
      <path d="M5 12h14" />
    </>
  ),
  delete: (
    <>
      <path d="M3 6h18" /> <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />{" "}
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />{" "}
      <line x1="10" x2="10" y1="11" y2="17" />{" "}
      <line x1="14" x2="14" y1="11" y2="17" />
    </>
  ),
  reset: (
    <>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />{" "}
      <path d="M3 3v5h5" />
    </>
  ),
  settings: (
    <>
      <line x1="21" x2="14" y1="4" y2="4" />{" "}
      <line x1="10" x2="3" y1="4" y2="4" />{" "}
      <line x1="21" x2="12" y1="12" y2="12" />{" "}
      <line x1="8" x2="3" y1="12" y2="12" />{" "}
      <line x1="21" x2="16" y1="20" y2="20" />{" "}
      <line x1="12" x2="3" y1="20" y2="20" />{" "}
      <line x1="14" x2="14" y1="2" y2="6" />{" "}
      <line x1="8" x2="8" y1="10" y2="14" />{" "}
      <line x1="16" x2="16" y1="18" y2="22" />
    </>
  ),
  "miles-km": (
    <>
      <path d="M8 3 4 7l4 4" /> <path d="M4 7h16" /> <path d="m16 21 4-4-4-4" />{" "}
      <path d="M20 17H4" />
    </>
  ),
  ring: (
    <>
      <path d="M10.1 2.182a10 10 0 0 1 3.8 0" />{" "}
      <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />{" "}
      <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />{" "}
      <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />{" "}
      <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />{" "}
      <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />{" "}
      <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />{" "}
      <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />
    </>
  ),
  "mode-center": (
    <>
      <circle cx="10" cy="12" r="8" strokeDasharray="2.6 3.2" />
      <rect x="12" y="6.5" width="10" height="11" rx="1.5" />
      <circle cx="17" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
  "mode-any": (
    <>
      <circle cx="9" cy="12" r="7" strokeDasharray="2.6 3.2" />
      <rect x="14" y="8.5" width="8" height="7" rx="1.5" />
    </>
  ),
  "mode-entire": (
    <>
      <circle cx="12" cy="12" r="9.5" strokeDasharray="2.6 3.2" />
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" />
    </>
  ),
  include: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" />{" "}
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  exclude: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />{" "}
      <path d="m15 9-6 6" /> <path d="m9 9 6 6" />
    </>
  ),
  show: (
    <>
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />{" "}
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  hide: (
    <>
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />{" "}
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />{" "}
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />{" "}
      <path d="m2 2 20 20" />
    </>
  ),
  paste: (
    <>
      <path d="M15 2H9a1 1 0 0 0-1 1v2c0 .6.4 1 1 1h6c.6 0 1-.4 1-1V3c0-.6-.4-1-1-1Z" />{" "}
      <path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2M16 4h2a2 2 0 0 1 2 2v2M11 14h10" />{" "}
      <path d="m17 10 4 4-4 4" />
    </>
  ),
  "state-filter": (
    <>
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </>
  ),
  map: (
    <>
      <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />{" "}
      <path d="M15 5.764v15" /> <path d="M9 3.236v15" />
    </>
  ),
  "zip-area": (
    <>
      <path d="M4 7.5 10 3l9 2.5 2 8-6 7.5-9-2-3-6z" />
      <circle cx="11.5" cy="11.5" r="1.6" fill="currentColor" />
    </>
  ),
  "street-map": (
    <>
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />{" "}
      <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />{" "}
      <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
    </>
  ),
  "zoom-in": (
    <>
      <circle cx="11" cy="11" r="8" />{" "}
      <line x1="21" x2="16.65" y1="21" y2="16.65" />{" "}
      <line x1="11" x2="11" y1="8" y2="14" />{" "}
      <line x1="8" x2="14" y1="11" y2="11" />
    </>
  ),
  "zoom-out": (
    <>
      <circle cx="11" cy="11" r="8" />{" "}
      <line x1="21" x2="16.65" y1="21" y2="16.65" />{" "}
      <line x1="8" x2="14" y1="11" y2="11" />
    </>
  ),
  fit: (
    <>
      <polyline points="15 3 21 3 21 9" /> <polyline points="9 21 3 21 3 15" />{" "}
      <line x1="21" x2="14" y1="3" y2="10" />{" "}
      <line x1="3" x2="10" y1="21" y2="14" />
    </>
  ),
  fullscreen: (
    <>
      <path d="M8 3H5a2 2 0 0 0-2 2v3" /> <path d="M21 8V5a2 2 0 0 0-2-2h-3" />{" "}
      <path d="M3 16v3a2 2 0 0 0 2 2h3" />{" "}
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </>
  ),
  "fullscreen-exit": (
    <>
      <path d="M8 3v3a2 2 0 0 1-2 2H3" /> <path d="M21 8h-3a2 2 0 0 1-2-2V3" />{" "}
      <path d="M3 16h3a2 2 0 0 1 2 2v3" />{" "}
      <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
    </>
  ),
  "panel-left": (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M9 3v18" />
    </>
  ),
  "panel-right": (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M15 3v18" />
    </>
  ),
  move: (
    <>
      <path d="M12 2v20" /> <path d="m15 19-3 3-3-3" />{" "}
      <path d="m19 9 3 3-3 3" /> <path d="M2 12h20" /> <path d="m5 9-3 3 3 3" />{" "}
      <path d="m9 5 3-3 3 3" />
    </>
  ),
  pobox: (
    <>
      <path d="M22 17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.5C2 7 4 5 6.5 5H18c2.2 0 4 1.8 4 4v8Z" />{" "}
      <polyline points="15,9 18,9 18,11" />{" "}
      <path d="M6.5 5C9 5 11 7 11 9.5V17a2 2 0 0 1-2 2" />{" "}
      <line x1="6" x2="7" y1="10" y2="10" />
    </>
  ),
  embed: (
    <>
      <polyline points="16 18 22 12 16 6" /> <polyline points="8 6 2 12 8 18" />
    </>
  ),
  compass: (
    <>
      <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />{" "}
      <circle cx="12" cy="12" r="10" />
    </>
  ),
  population: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />{" "}
      <circle cx="9" cy="7" r="4" /> <path d="M22 21v-2a4 4 0 0 0-3-3.87" />{" "}
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  income: (
    <>
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />{" "}
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </>
  ),
  age: (
    <>
      <path d="M5 22h14" /> <path d="M5 2h14" />{" "}
      <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />{" "}
      <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
    </>
  ),
  "land-area": (
    <>
      <path d="m12 8 6-3-6-3v10" />{" "}
      <path d="m8 11.99-5.5 3.14a1 1 0 0 0 0 1.74l8.5 4.86a2 2 0 0 0 2 0l8.5-4.86a1 1 0 0 0 0-1.74L16 12" />{" "}
      <path d="m6.49 12.85 11.02 6.3" /> <path d="M17.51 12.85 6.5 19.15" />
    </>
  ),
  distance: (
    <>
      <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />{" "}
      <path d="m14.5 12.5 2-2" /> <path d="m11.5 9.5 2-2" />{" "}
      <path d="m8.5 6.5 2-2" /> <path d="m17.5 15.5 2-2" />
    </>
  ),
  city: (
    <>
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />{" "}
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />{" "}
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" /> <path d="M10 6h4" />{" "}
      <path d="M10 10h4" /> <path d="M10 14h4" /> <path d="M10 18h4" />
    </>
  ),
  county: (
    <>
      <line x1="3" x2="21" y1="22" y2="22" />{" "}
      <line x1="6" x2="6" y1="18" y2="11" />{" "}
      <line x1="10" x2="10" y1="18" y2="11" />{" "}
      <line x1="14" x2="14" y1="18" y2="11" />{" "}
      <line x1="18" x2="18" y1="18" y2="11" />{" "}
      <polygon points="12 2 20 7 4 7" />
    </>
  ),
  state: (
    <>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />{" "}
      <line x1="4" x2="4" y1="22" y2="15" />
    </>
  ),
  "zip-code": (
    <>
      <line x1="4" x2="20" y1="9" y2="9" />{" "}
      <line x1="4" x2="20" y1="15" y2="15" />{" "}
      <line x1="10" x2="8" y1="3" y2="21" />{" "}
      <line x1="16" x2="14" y1="3" y2="21" />
    </>
  ),
  table: (
    <>
      <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18" />
    </>
  ),
  list: (
    <>
      <path d="M3 12h.01" /> <path d="M3 18h.01" /> <path d="M3 6h.01" />{" "}
      <path d="M8 12h13" /> <path d="M8 18h13" /> <path d="M8 6h13" />
    </>
  ),
  sort: (
    <>
      <path d="m21 16-4 4-4-4" /> <path d="M17 20V4" />{" "}
      <path d="m3 8 4-4 4 4" /> <path d="M7 4v16" />
    </>
  ),
  "sort-up": (
    <>
      <path d="m3 8 4-4 4 4" /> <path d="M7 4v16" /> <path d="M11 12h4" />{" "}
      <path d="M11 16h7" /> <path d="M11 20h10" />
    </>
  ),
  "sort-down": (
    <>
      <path d="m3 16 4 4 4-4" /> <path d="M7 20V4" /> <path d="M11 4h10" />{" "}
      <path d="M11 8h7" /> <path d="M11 12h4" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v16a2 2 0 0 0 2 2h16" /> <path d="M18 17V9" />{" "}
      <path d="M13 17V5" /> <path d="M8 17v-3" />
    </>
  ),
  percent: (
    <>
      <line x1="19" x2="5" y1="5" y2="19" />{" "}
      <circle cx="6.5" cy="6.5" r="2.5" />{" "}
      <circle cx="17.5" cy="17.5" r="2.5" />
    </>
  ),
  updated: (
    <>
      <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5" />{" "}
      <path d="M16 2v4" /> <path d="M8 2v4" /> <path d="M3 10h5" />{" "}
      <path d="M17.5 17.5 16 16.3V14" /> <circle cx="16" cy="16" r="6" />
    </>
  ),
  "data-sources": (
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />{" "}
      <path d="M3 5V19A9 3 0 0 0 21 19V5" /> <path d="M3 12A9 3 0 0 0 21 12" />
    </>
  ),
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />{" "}
      <polyline points="7 10 12 15 17 10" />{" "}
      <line x1="12" x2="12" y1="15" y2="3" />
    </>
  ),
  excel: (
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />{" "}
      <path d="M14 2v4a2 2 0 0 0 2 2h4" /> <path d="M8 13h2" />{" "}
      <path d="M14 13h2" /> <path d="M8 17h2" /> <path d="M14 17h2" />
    </>
  ),
  csv: (
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />{" "}
      <path d="M14 2v4a2 2 0 0 0 2 2h4" /> <path d="M10 9H8" />{" "}
      <path d="M16 13H8" /> <path d="M16 17H8" />
    </>
  ),
  copy: (
    <>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />{" "}
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </>
  ),
  copied: (
    <>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />{" "}
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />{" "}
      <path d="m9 14 2 2 4-4" />
    </>
  ),
  ads: (
    <>
      <path d="m3 11 18-5v12L3 14v-3z" />{" "}
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </>
  ),
  kml: (
    <>
      <circle cx="12" cy="12" r="10" />{" "}
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />{" "}
      <path d="M2 12h20" />
    </>
  ),
  geojson: (
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />{" "}
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />{" "}
      <path d="M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1" />{" "}
      <path d="M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1" />
    </>
  ),
  image: (
    <>
      <path d="M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21" />{" "}
      <path d="m14 19 3 3v-5.5" /> <path d="m17 22 3-3" />{" "}
      <circle cx="9" cy="9" r="2" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" /> <circle cx="6" cy="12" r="3" />{" "}
      <circle cx="18" cy="19" r="3" />{" "}
      <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />{" "}
      <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />{" "}
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  print: (
    <>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />{" "}
      <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />{" "}
      <rect x="6" y="14" width="12" height="8" rx="1" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="10" /> <path d="M12 16v-4" />{" "}
      <path d="M12 8h.01" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />{" "}
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /> <path d="M12 17h.01" />
    </>
  ),
  warning: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />{" "}
      <path d="M12 9v4" /> <path d="M12 17h.01" />
    </>
  ),
  success: (
    <>
      <circle cx="12" cy="12" r="10" /> <path d="m9 12 2 2 4-4" />
    </>
  ),
  error: (
    <>
      <circle cx="12" cy="12" r="10" /> <path d="m15 9-6 6" />{" "}
      <path d="m9 9 6 6" />
    </>
  ),
  loading: (
    <>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </>
  ),
  check: (
    <>
      <path d="M20 6 9 17l-5-5" />
    </>
  ),
  keyboard: (
    <>
      <path d="M10 8h.01" /> <path d="M12 12h.01" /> <path d="M14 8h.01" />{" "}
      <path d="M16 12h.01" /> <path d="M18 8h.01" /> <path d="M6 8h.01" />{" "}
      <path d="M7 16h10" /> <path d="M8 12h.01" />{" "}
      <rect width="20" height="16" x="2" y="4" rx="2" />
    </>
  ),
  about: (
    <>
      <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />{" "}
      <line x1="12" x2="12" y1="16" y2="12" />{" "}
      <line x1="12" x2="12.01" y1="8" y2="8" />
    </>
  ),
  contact: (
    <>
      <rect width="20" height="16" x="2" y="4" rx="2" />{" "}
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </>
  ),
  privacy: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />{" "}
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  terms: (
    <>
      <path d="M15 12h-5" /> <path d="M15 8h-5" />{" "}
      <path d="M19 17V5a2 2 0 0 0-2-2H4" />{" "}
      <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />
    </>
  ),
  faq: (
    <>
      <path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />{" "}
      <path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1" />
    </>
  ),
  guide: (
    <>
      <path d="M12 7v14" />{" "}
      <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
    </>
  ),
  business: (
    <>
      <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />{" "}
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />{" "}
      <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />{" "}
      <path d="M2 7h20" />{" "}
      <path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7" />
    </>
  ),
  cookie: (
    <>
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />{" "}
      <path d="M8.5 8.5v.01" /> <path d="M16 15.5v.01" />{" "}
      <path d="M12 12v.01" /> <path d="M11 17v.01" /> <path d="M7 14v.01" />
    </>
  ),
  lock: (
    <>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />{" "}
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
} as const;

export type IconName = keyof typeof paths;

type Props = SVGProps<SVGSVGElement> & {
  name: IconName;
  size?: number;
  title?: string;
};

export function Icon({ name, size = 20, title, ...rest }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {paths[name]}
    </svg>
  );
}
