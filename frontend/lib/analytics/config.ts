/**
 * Google Analytics 4 switch. The Measurement ID (G-…) comes from
 * NEXT_PUBLIC_GA_ID at build time (frontend env file, never committed).
 * Only gtag.js with this ID – never Google Tag Manager (SR 2026-12-07).
 */

const RAW_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

/** The Measurement ID, or "" when it is missing or not a G- ID. */
export const GA_ID = /^G-[A-Z0-9]{4,20}$/.test(RAW_ID) ? RAW_ID : "";

/** GA is built into the pages only in production builds with an ID (never dev or Vitest). */
export const GA_ENABLED = process.env.NODE_ENV === "production" && GA_ID !== "";
