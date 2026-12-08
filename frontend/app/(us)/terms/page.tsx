import Link from "next/link";
import { TextPage, UpdatedOn } from "@/components/text/TextPage";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import {
  CONTACT_EMAIL,
  CREDIT_LINE,
  FOOTER_DISCLAIMER,
  LEGAL_LAW,
  LEGAL_UPDATED,
} from "@/lib/site";

export const metadata = pageMetadata(PAGE_META.terms);

/**
 * Terms of use (preview 12). A plain-English template, not legal advice:
 * SR must read it before launch (resources/docs/HANDOFF.md, open items).
 */
export default function TermsPage() {
  return (
    <TextPage
      crumb="Terms of use"
      path={PAGE_META.terms.path}
      title="Terms of use"
      lead="The simple rules for using AreaZips."
      aside
    >
      <UpdatedOn day={LEGAL_UPDATED} />
      <p className="lead2">
        By using AreaZips you agree to these terms. They are short, so please
        read them.
      </p>

      <h2 id="free">1. Free to use</h2>
      <p>
        You may use the tools and download results for personal and business
        work, at no cost and without an account.
      </p>

      <h2 id="credit">2. Reusing maps, lists and data</h2>
      <p>
        You may share and publish map pictures, lists and exports you made with
        AreaZips if you credit AreaZips and the original data sources, for
        example: “{CREDIT_LINE}” The sources and their licences are on{" "}
        <Link prefetch={false} href="/data-sources/">
          Data sources
        </Link>
        ; GeoNames data is licensed CC BY 4.0 and needs credit.
      </p>

      <h2 id="fair">3. Fair use</h2>
      <p>
        Please do not scrape the site, download our data files in bulk with
        scripts or bots, overload our servers, or copy the site as a whole. If
        you need large amounts of data,{" "}
        <Link prefetch={false} href="/contact/">
          contact us
        </Link>
        .
      </p>

      <h2 id="no-guarantee">4. No guarantee</h2>
      <p>
        We work hard to keep the data correct, but it comes from public sources
        and can be out of date or wrong. ZIP code shapes are Census ZCTAs, not
        official USPS delivery areas, population figures are estimates, and
        distances are straight lines. Check important details with the official
        source before you rely on them – for example for taxes, legal matters or
        deliveries. The site is provided “as is”, without warranties of any
        kind.
      </p>

      <h2 id="liability">5. Limits of liability</h2>
      <p>
        To the extent the law allows, AreaZips is not liable for any loss or
        damage that comes from using the site, its tools or its data.
      </p>

      <h2 id="usps">6. Not the USPS</h2>
      <p>
        {FOOTER_DISCLAIMER} AreaZips is an independent tool and is not endorsed
        by the USPS.
      </p>

      <h2 id="third-party">7. Third-party links and services</h2>
      <p>
        Pages link to other websites, the street map loads tiles from
        OpenFreeMap, and ads, if shown, come from Google. Their own terms and
        privacy policies apply to their services; we are not responsible for
        them.
      </p>

      <h2 id="changes">8. Changes</h2>
      <p>
        We may update these terms. The date at the top shows the latest version.
        Using the site after a change means you accept the new terms.
      </p>

      <h2 id="law">9. Governing law</h2>
      <p>
        These terms are governed by {LEGAL_LAW} law. If you are a consumer, you
        keep the rights your own country’s law gives you.
      </p>

      <h2 id="contact">10. Contact</h2>
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </TextPage>
  );
}
