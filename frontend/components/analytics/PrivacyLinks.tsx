"use client";

import { useState, useSyncExternalStore } from "react";
import {
  consentStore,
  openConsent,
  saveConsent,
} from "@/lib/analytics/consent-state";

/**
 * Footer items (only in builds with GA): "Cookie settings" reopens the consent
 * banner (visitors in the EEA, UK and Switzerland; its place is kept, hidden,
 * for others, so nothing moves), "Your privacy choices" turns analytics off
 * (US state privacy laws).
 */
export function PrivacyLinks() {
  const s = useSyncExternalStore(
    consentStore.subscribe,
    consentStore.get,
    consentStore.getServer,
  );
  const [done, setDone] = useState(false);
  return (
    <>
      <li
        className="consent-only"
        data-show={s.active && s.needs ? "" : undefined}
      >
        <button type="button" className="link-btn" onClick={openConsent}>
          Cookie settings
        </button>
      </li>
      <li>
        <button
          type="button"
          className="link-btn"
          data-privacy-choices=""
          onClick={() => {
            saveConsent("denied");
            setDone(true);
          }}
        >
          Your privacy choices
        </button>
        <span className="privacy-done" role="status">
          {done ? "Analytics is off for this browser." : ""}
        </span>
      </li>
    </>
  );
}
