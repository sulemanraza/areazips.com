"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ConsentChoice } from "@/lib/analytics/consent";
import {
  CONSENT_OPEN_EVENT,
  consentStore,
  saveConsent,
} from "@/lib/analytics/consent-state";

/**
 * Consent banner, only for visitors in the EEA, UK and Switzerland (and only
 * until they choose); "Cookie settings" in the footer opens it again. Always
 * in the HTML (so it can show at first paint, LCP), visible only with
 * <html data-consent="ask">. Fixed at the bottom: never moves the layout.
 */
export function ConsentBanner() {
  const s = useSyncExternalStore(
    consentStore.subscribe,
    consentStore.get,
    consentStore.getServer,
  );
  const [reopened, setReopened] = useState(false);
  const back = useRef<HTMLElement | null>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const open = () => {
      back.current = document.activeElement as HTMLElement | null;
      setReopened(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  const shown = s.active && s.needs && (reopened || (s.checked && !s.choice));
  // Shown / hidden by <html data-consent="ask"> (styles/consent.css): the head
  // script may set it before first paint; here the country check decides.
  // A click before the country check (banner shown by the head script) must
  // still close it, so a choice also decides.
  const decided = s.checked || reopened || s.choice !== null;
  useEffect(() => {
    if (!decided) return;
    if (shown) document.documentElement.dataset.consent = "ask";
    else delete document.documentElement.dataset.consent;
  }, [decided, shown]);
  // After the banner is visible (effect above), so focus can land on it.
  useEffect(() => {
    if (reopened) first.current?.focus();
  }, [reopened]);

  const choose = (choice: ConsentChoice) => {
    saveConsent(choice);
    setReopened(false);
    back.current?.focus();
  };
  return (
    <section
      className="consent"
      aria-labelledby="consent-title"
      data-consent={s.choice ?? "unset"}
    >
      <div className="consent-box">
        <p id="consent-title" className="consent-title">
          Cookies for statistics
        </p>
        <p>
          With your OK, Google Analytics sets cookies so we can see which pages
          and tools people use. It never gets the ZIP codes, places or location
          you search for. You can change this any time under “Cookie settings”
          at the bottom of every page.{" "}
          <Link prefetch={false} href="/privacy/#analytics">
            Privacy policy
          </Link>
        </p>
        <div className="consent-btns">
          <button
            ref={first}
            type="button"
            className="btn"
            data-choice="denied"
            onClick={() => choose("denied")}
          >
            Reject
          </button>
          <button
            type="button"
            className="btn btn-brand"
            data-choice="granted"
            onClick={() => choose("granted")}
          >
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}
