import Link from "next/link";
import { TextPage } from "@/components/text/TextPage";
import { Icon } from "@/components/ui/Icon";
import { JsonLd } from "@/components/ui/JsonLd";
import { contactJsonLd } from "@/lib/json-ld";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata = pageMetadata(PAGE_META.contact);
const { path } = PAGE_META.contact;
/** The H1, also the ContactPage name in JSON-LD. */
const TITLE = "Contact us";

/** Contact: one mailbox, what to write, what we cannot help with. No form (preview 10). */
export default function ContactPage() {
  return (
    <TextPage
      crumb="Contact"
      path={path}
      title={TITLE}
      lead="Report a data mistake, a bug, or tell us what tool you need."
      aside
    >
      <JsonLd data={contactJsonLd(path, TITLE)} />
      <div className="card mailbox">
        <span className="mailbox-icon">
          <Icon name="contact" size={24} />
        </span>
        <div>
          <a className="mailbox-addr" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          <p>We read every message.</p>
        </div>
      </div>

      <h2>What to write</h2>
      <ul>
        <li>
          <strong>Data mistake:</strong> the ZIP code, the page, and what looks
          wrong. A link to a source helps us fix it fast.
        </li>
        <li>
          <strong>Bug:</strong> what you clicked, what happened, and your
          browser and device.
        </li>
        <li>
          <strong>Feature idea:</strong> what you are trying to do. We plan new
          tools from these messages.
        </li>
      </ul>

      <h2>What we cannot help with</h2>
      <ul>
        <li>
          Mail delivery, a lost package or the ZIP code of a street address:
          please contact the USPS. AreaZips is not part of the USPS.
        </li>
        <li>
          ZIP code shapes on our maps are Census ZCTAs, so they can differ from
          USPS routes. See{" "}
          <Link prefetch={false} href="/data-sources/">
            Data sources
          </Link>
          .
        </li>
      </ul>
      <p className="note-box">
        We use your email only to reply to you. See our{" "}
        <Link prefetch={false} href="/privacy/">
          Privacy policy
        </Link>
        .
      </p>
    </TextPage>
  );
}
