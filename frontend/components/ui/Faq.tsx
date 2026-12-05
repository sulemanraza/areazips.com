import { JsonLd } from "@/components/ui/JsonLd";
import { faqJsonLd, type FaqItem } from "@/lib/json-ld";

type Props = {
  id: string;
  title: string;
  items: readonly FaqItem[];
  /** Add FAQPage JSON-LD (home and location pages only, per SEO-KEYWORDS.md). */
  withSchema?: boolean;
};

/** FAQ section as two columns of <details> cards. The first answer starts open. */
export function Faq({ id, title, items, withSchema = false }: Props) {
  if (items.length === 0) return null;
  const headingId = `${id}-title`;
  return (
    <section className="sec" id={id} aria-labelledby={headingId}>
      <span className="eyebrow">FAQ</span>
      <h2 id={headingId}>{title}</h2>
      <div className="faq-grid">
        {items.map((item, i) => (
          <details className="card" key={item.question} open={i === 0}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
      {withSchema ? <JsonLd data={faqJsonLd(items)} /> : null}
    </section>
  );
}
