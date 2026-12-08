import Link from "next/link";

type Props = {
  id: string;
  /** First line of the heading. */
  title: string;
  /** Second line, shown in green. */
  highlight: string;
  href: string;
  label: string;
};

/** Dark call-to-action band at the end of a page. */
export function Cta({ id, title, highlight, href, label }: Props) {
  return (
    <section className="cta" aria-labelledby={id}>
      <h2 id={id}>
        {title}
        <br />
        <em>{highlight}</em>
      </h2>
      <Link prefetch={false} className="btn" href={href}>
        {label}
      </Link>
    </section>
  );
}
