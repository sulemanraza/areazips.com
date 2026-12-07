"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { whenIdle } from "@/components/ui/useAsyncValue";
import {
  consentStore,
  gaMayLoad,
  startConsent,
} from "@/lib/analytics/consent-state";
import { trackPageView } from "@/lib/analytics/track";

/**
 * Google Analytics 4 (gtag.js with the Measurement ID only, no Tag Manager).
 * Rendered by app/layout.tsx only in production builds with an ID; it also
 * stays off in automated browsers (tests, e2e), so they never send data.
 * Consent Mode defaults come first from public/js/consent-init.js.
 */
export function Analytics({ gaId }: { gaId: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (navigator.webdriver) return;
    // After the page has loaded and is idle: gtag.js and the country check
    // never compete with the first paint (Lighthouse). The banner can already
    // show from the head script.
    let cancelIdle = () => {};
    const start = () => {
      cancelIdle = whenIdle(() => {
        setOn(true);
        void startConsent();
      });
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      cancelIdle();
    };
  }, []);
  usePageViews(on);
  // Consent Mode basic mode: in the EEA/UK/CH gtag.js loads only after
  // Accept (no cookieless pings before a choice); after Reject or "Your
  // privacy choices" it never loads. Elsewhere it loads once the country is known.
  const mayLoad = useSyncExternalStore(
    consentStore.subscribe,
    () => gaMayLoad(consentStore.get()),
    () => false,
  );
  return on && mayLoad ? <GoogleAnalytics gaId={gaId} /> : null;
}

/**
 * One page view per new path (client-side page change). Hash and
 * replaceState changes keep the path, so they send none; the first page view
 * comes from GA's config.
 */
function usePageViews(on: boolean) {
  const path = usePathname();
  const last = useRef<{ path: string; href: string } | null>(null);
  useEffect(() => {
    if (!on) return;
    const prev = last.current;
    last.current = { path, href: location.href };
    if (prev && prev.path !== path) trackPageView(prev.href);
  }, [on, path]);
}
