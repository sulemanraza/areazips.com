import Link from "next/link";
import { TextPage, UpdatedOn } from "@/components/text/TextPage";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import {
  PrivacyBasis,
  PrivacyController,
} from "@/components/text/PrivacyLegal";
import {
  CONTACT_EMAIL,
  DPA,
  FOUNDER,
  LEGAL_COUNTRY,
  LEGAL_UPDATED,
} from "@/lib/site";

export const metadata = pageMetadata(PAGE_META.privacy);

const TOC = [
  { id: "controller", label: "Who is responsible" },
  { id: "collect", label: "What we collect" },
  { id: "searches", label: "Your searches" },
  { id: "storage", label: "Saved settings" },
  { id: "analytics", label: "Analytics" },
  { id: "map", label: "Street map" },
  { id: "ads", label: "Ads" },
  { id: "basis", label: "Legal basis" },
  { id: "retention", label: "How long we keep data" },
  { id: "transfers", label: "Transfers" },
  { id: "rights", label: "Your rights" },
  { id: "contact", label: "Contact" },
] as const;

/**
 * Privacy policy (preview 11). A plain-English template, not legal advice:
 * SR must read it before launch (resources/docs/HANDOFF.md, open items).
 */
export default function PrivacyPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <TextPage
      crumb="Privacy policy"
      path={PAGE_META.privacy.path}
      title="Privacy policy"
      lead="What we collect, what we don’t, and your choices."
      toc={TOC}
      aside
    >
      <UpdatedOn day={LEGAL_UPDATED} />
      <p className="lead2">
        Short version: you do not need an account and your searches run in your
        browser. We count visits with Cloudflare (no cookies) and Google
        Analytics, which never gets what you type and, in Europe, the UK and
        Switzerland, loads only if you accept.
      </p>

      <PrivacyController
        name={FOUNDER.name}
        country={LEGAL_COUNTRY}
        mail={mail}
      />

      <h2 id="collect">What we collect</h2>
      <ul>
        <li>
          <strong>No accounts.</strong> We never ask for your name, email or a
          password to use the tools.
        </li>
        <li>
          <strong>Technical logs.</strong> Our host, Cloudflare, handles basic
          technical data (such as IP address, browser and time) to deliver the
          pages and protect the site from attacks.
        </li>
        <li>
          <strong>Emails you send us.</strong> If you write to us, we keep your
          email so we can reply.
        </li>
      </ul>

      <h2 id="searches">Your searches</h2>
      <p>
        ZIP codes, cities, lists you paste and your location (only if you press
        “ZIP codes near me” and allow it) are processed{" "}
        <strong>in your browser</strong>. They are not sent to us or saved by
        us. A share link holds your search in the link itself, so anyone you
        send it to can see that search.
      </p>

      <h2 id="storage">Saved settings</h2>
      <p>
        We use your browser’s local storage for preferences: light or dark
        theme, which panels and map key are open, the table columns you choose,
        and your cookie choice. For the length of a visit we also keep your
        country (for example “DE”), which our host Cloudflare tells your
        browser, to know whether to ask about cookies. These stay on your
        device, are never sent to us, and you can clear them in your browser at
        any time. AreaZips itself sets no cookies; Google Analytics cookies are
        explained below.
      </p>

      <h2 id="analytics">Analytics</h2>
      <p>
        <strong>Cloudflare Web Analytics</strong> counts visits and popular
        pages. It uses no cookies, does not build a profile of you and does not
        follow you to other websites.
      </p>
      <p>
        <strong>Google Analytics 4</strong> shows us which pages and tools
        people use: page views, and tool actions such as “a radius search with 2
        rings”, “a CSV export” or “the street map turned on”. It never gets the
        ZIP codes, cities or lists you type, your location, or the part of a
        page address after “?” or “#” (where a search can be). Google processes
        this data for us; see{" "}
        <a href="https://policies.google.com/privacy" rel="noopener">
          Google’s privacy policy
        </a>
        .
      </p>
      <ul>
        <li>
          <strong>Europe (EEA), the UK and Switzerland:</strong> Google
          Analytics does not load at all until you press “Accept” in our cookie
          message, so before you choose Google receives nothing from us, not
          even signals without cookies. After “Reject”, it never loads.
        </li>
        <li>
          <strong>Elsewhere:</strong> Google Analytics may set cookies (named
          _ga). You can turn it off with “Your privacy choices”.
        </li>
        <li>
          <strong>Change your choice any time:</strong> “Cookie settings”
          (Europe, UK, Switzerland) or “Your privacy choices” at the bottom of
          every page. Turning analytics off stops Google Analytics completely in
          this browser and deletes the _ga cookies. You can also block cookies
          in your browser.
        </li>
      </ul>

      <h2 id="map">Street map</h2>
      <p>
        The maps work without any outside service. If you turn on “Street map”,
        map tiles load from OpenFreeMap; like any website, their servers receive
        your IP address to send the tiles.
      </p>

      <h2 id="ads">Ads (if and when shown)</h2>
      <p>
        AreaZips may show ads through Google AdSense in the future. If and when
        it does, Google and its partners may use cookies to show and measure
        ads, and visitors in the European Economic Area, the UK and Switzerland
        will first see a consent message from a Google-certified consent tool;
        no ad cookies are used before you choose. You can read{" "}
        <a href="https://policies.google.com/technologies/ads" rel="noopener">
          how Google uses information in ads
        </a>
        . We will update this page when ads start.
      </p>

      <PrivacyBasis />

      <h2 id="rights">Your rights</h2>
      <ul>
        <li>
          Depending on where you live – for example under the GDPR (EU, UK) or
          the CCPA (California) – you can ask what personal data we hold about
          you, ask us to correct or delete it, and object to its use.
        </li>
        <li>
          <strong>Your privacy choices:</strong> under US state privacy laws you
          can opt out of analytics; the “Your privacy choices” button at the
          bottom of every page does this for your browser.
        </li>
        <li>
          Besides analytics, the only personal data we hold is email you send
          us. Write to {mail} and we will answer or delete it.
        </li>
        <li>
          You can also complain to your data protection authority – in Spain the{" "}
          <a href={DPA.url} rel="noopener">
            {DPA.name}
          </a>{" "}
          (Agencia Española de Protección de Datos).
        </li>
        <li>We do not sell personal data.</li>
      </ul>

      <h2 id="children">Children</h2>
      <p>
        AreaZips is not aimed at children under 13, and we do not knowingly
        collect their information.
      </p>

      <h2 id="changes">Changes</h2>
      <p>
        If we change this policy, we update the date at the top of this page.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about privacy: {mail}. See also our{" "}
        <Link href="/terms/">Terms of use</Link>.
      </p>
    </TextPage>
  );
}
