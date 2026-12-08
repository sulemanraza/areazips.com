import type { ReactNode } from "react";
import {
  EMAIL_RETENTION_MONTHS,
  FOUNDER,
  GA_RETENTION_MONTHS,
  LEGAL_COUNTRY,
} from "@/lib/site";

/**
 * The GDPR Art. 13 parts of the privacy policy (SR 2026-12-08): who is
 * responsible, legal basis, how long we keep data and transfers. A
 * plain-English template, not legal advice.
 */
export function PrivacyController({ mail }: { mail: ReactNode }) {
  return (
    <>
      <h2 id="controller">Who is responsible</h2>
      <p>
        The data controller for AreaZips is {FOUNDER.name}, {LEGAL_COUNTRY}.
        Contact: {mail}.
      </p>
    </>
  );
}

/** Legal basis, retention and transfers. */
export function PrivacyBasis() {
  return (
    <>
      <h2 id="basis">Legal basis</h2>
      <ul>
        <li>
          <strong>Google Analytics:</strong> your consent (GDPR Art. 6(1)(a)) in
          the EEA, the UK and Switzerland. You can withdraw it at any time with
          “Cookie settings”.
        </li>
        <li>
          <strong>Cloudflare logs and security:</strong> our legitimate interest
          in delivering the site and keeping it safe (Art. 6(1)(f)).
        </li>
        <li>
          <strong>Emails you send us:</strong> to answer you (Art. 6(1)(b) and
          (f)).
        </li>
      </ul>

      <h2 id="retention">How long we keep data</h2>
      <ul>
        <li>
          Google Analytics data is kept for {GA_RETENTION_MONTHS} months, then
          deleted by Google.
        </li>
        <li>
          Emails are deleted when we no longer need them to answer you, at the
          latest after {EMAIL_RETENTION_MONTHS} months.
        </li>
      </ul>

      <h2 id="transfers">Transfers outside the EU</h2>
      <p>
        Google and Cloudflare may process data in the United States. Both take
        part in the EU-US Data Privacy Framework, which the European Commission
        recognises as giving adequate protection.
      </p>
    </>
  );
}
