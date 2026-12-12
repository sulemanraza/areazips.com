import Link from "next/link";
import type { ReactNode } from "react";
import { PrivacyLinks } from "@/components/analytics/PrivacyLinks";
import { GA_ENABLED } from "@/lib/analytics/config";
import { getLaunchStates, statePath } from "@/lib/us/locations";
import {
  FOOTER_DATA,
  FOOTER_DISCLAIMER,
  FOOTER_SITE,
  FOOTER_TOOLS,
  SITE_NAME,
  SITE_TAGLINE,
  type NavLink,
} from "@/lib/site";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";

function LinkColumn({
  title,
  links,
  extra,
}: {
  title: string;
  links: readonly NavLink[];
  /** More list items after the links (privacy buttons). */
  extra?: ReactNode;
}) {
  return (
    <div>
      <p className="ftr-label">{title}</p>
      <ul className="ftr-links">
        {links.map((link) => (
          <li key={link.href}>
            <Link prefetch={false} href={link.href}>
              {link.label}
            </Link>
          </li>
        ))}
        {extra}
      </ul>
    </div>
  );
}

const DIRECTORY_LINKS: readonly NavLink[] = [
  { href: "/zip-codes/", label: "All US states" },
  ...getLaunchStates().map((s) => ({
    href: statePath(s.code),
    label: `${s.name} ZIPs`,
  })),
];

/** Site footer with link columns, the USPS disclaimer and data credits (required on every page). */
export function Footer() {
  // Static export: the year is fixed at build time, and the site is rebuilt with each data update.
  const year = new Date().getFullYear();

  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-grid">
          <div>
            <Logo />
            <p className="muted mt-3.5 max-w-[36ch]">
              {SITE_TAGLINE} Free ZIP code radius maps, city lists and Excel
              export.
            </p>
            <SocialLinks />
          </div>
          <LinkColumn title="Tools" links={FOOTER_TOOLS} />
          <LinkColumn title="Directory" links={DIRECTORY_LINKS} />
          <LinkColumn
            title={SITE_NAME}
            links={FOOTER_SITE}
            extra={GA_ENABLED ? <PrivacyLinks /> : null}
          />
        </div>
        {/* Two short lines (SR 2026-12-07): credits left, USPS note right
            from 768px (SR 2026-12-12); full credits on /data-sources/. */}
        <div className="ftr-legal">
          <p>
            © {year} {SITE_NAME} · {FOOTER_DATA} ·{" "}
            <Link prefetch={false} href="/data-sources/">
              Data sources
            </Link>
          </p>
          <p>{FOOTER_DISCLAIMER}</p>
        </div>
      </div>
    </footer>
  );
}
