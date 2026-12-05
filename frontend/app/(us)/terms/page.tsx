import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageIntro } from "@/components/layout/PageIntro";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.terms);

// Step 5 adds the full text (preview 12-terms.html).
export default function TermsPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "Terms of use" }]}
      />
      <PageIntro
        title="Terms of use"
        lead="The simple rules for using AreaZips."
      />
    </>
  );
}
