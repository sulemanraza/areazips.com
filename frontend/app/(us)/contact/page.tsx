import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageIntro } from "@/components/layout/PageIntro";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.contact);

// Step 5 adds the full text (preview 10-contact.html).
export default function ContactPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "Contact" }]}
      />
      <PageIntro
        title="Contact us"
        lead="Report a data mistake, a bug, or tell us what tool you need."
      />
    </>
  );
}
