import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageIntro } from "@/components/layout/PageIntro";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.dataSources);

// Step 5 adds the full text (preview 08-data-sources.html).
export default function DataSourcesPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "Data sources" }]}
      />
      <PageIntro
        title="Data sources"
        lead="Where our ZIP code data comes from, and what it can and cannot tell you."
      />
    </>
  );
}
