import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageIntro } from "@/components/layout/PageIntro";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.privacy);

// Step 5 adds the full text (preview 11-privacy.html).
export default function PrivacyPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "Privacy policy" }]}
      />
      <PageIntro
        title="Privacy policy"
        lead="What we collect, what we don’t, and your choices."
      />
    </>
  );
}
