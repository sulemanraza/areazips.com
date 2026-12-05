import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageIntro } from "@/components/layout/PageIntro";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.about);

// Step 5 adds the full text (preview 09-about.html).
export default function AboutPage() {
  return (
    <>
      <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "About" }]} />
      <PageIntro
        title="About AreaZips"
        lead="Free, fast and honest ZIP code tools for small businesses and everyone else."
      />
    </>
  );
}
