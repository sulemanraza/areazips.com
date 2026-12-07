import Link from "next/link";
import { TextPage, UpdatedOn } from "@/components/text/TextPage";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, LEGAL_UPDATED } from "@/lib/site";

export const metadata = pageMetadata(PAGE_META.privacy);

const TOC = [
  { id: "collect", label: "What we collect" },
  { id: "searches", label: "Your searches" },
  { id: "storage", label: "Saved settings" },
  { id: "analytics", label: "Analytics" },
  { id: "map", label: "Street map" },
  { id: "ads", label: "Ads" },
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
      title="Privacy policy"
      lead="What we collect, what we don’t, and your choices."
      toc={TOC}
    >
      <UpdatedOn day={LEGAL_UPDATED} />
      <p className="lead2">
        Short version: you do not need an account, your searches run in your
        browser, and our analytics use no cookies.
      </p>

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
        We use your browser’s local storage only for preferences: light or dark
        theme, which panels and map key are open, and the table columns you
        choose. They stay on your device, are never sent to us, and you can
        clear them in your browser at any time. We set no cookies.
      </p>

      <h2 id="analytics">Analytics</h2>
      <p>
        We use Cloudflare Web Analytics to count visits and popular pages. It
        uses no cookies, does not build a profile of you and does not follow you
        to other websites.
      </p>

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

      <h2 id="rights">Your rights</h2>
      <ul>
        <li>
          Depending on where you live – for example under the GDPR (EU, UK) or
          the CCPA (California) – you can ask what personal data we hold about
          you, ask us to correct or delete it, and object to its use.
        </li>
        <li>
          The only personal data we hold is email you send us. Write to {mail}{" "}
          and we will answer or delete it.
        </li>
        <li>We do not sell or share personal data.</li>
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
