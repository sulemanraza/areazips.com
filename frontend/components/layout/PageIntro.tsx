import type { ReactNode } from "react";

type Props = {
  /** H1 text before the highlighted part. */
  title: string;
  /** Optional H1 part shown with the green → indigo gradient. */
  highlight?: string;
  lead?: ReactNode;
  /** Home uses a taller intro. */
  isHome?: boolean;
};

/** Page heading block with the one <h1> of the page. */
export function PageIntro({ title, highlight, lead, isHome = false }: Props) {
  return (
    <section className={isHome ? "intro-hero is-home" : "intro-hero"}>
      <h1>
        {title}
        {highlight ? <em>{highlight}</em> : null}
      </h1>
      {lead ? <p className="lead">{lead}</p> : null}
    </section>
  );
}
