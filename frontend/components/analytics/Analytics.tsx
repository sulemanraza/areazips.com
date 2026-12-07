"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { whenIdle } from "@/components/ui/useAsyncValue";
import { consentStore, startConsent } from "@/lib/analytics/consent-state";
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
  // A stored "denied" (Reject, "Your privacy choices") loads no gtag.js at all;
  // Accept later loads it.
  const denied = useSyncExternalStore(
    consentStore.subscribe,
    () => consentStore.get().choice === "denied",
    () => false,
  );
  return on && !denied ? <GoogleAnalytics gaId={gaId} /> : null;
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
