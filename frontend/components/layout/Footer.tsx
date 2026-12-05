import Link from "next/link";
import { getLaunchStates, statePath } from "@/lib/us/locations";
import {
  FOOTER_SITE,
  FOOTER_TOOLS,
  SITE_NAME,
  SITE_TAGLINE,
  type NavLink,
} from "@/lib/site";
import { Logo } from "./Logo";

function LinkColumn({
  title,
  links,
}: {
  title: string;
  links: readonly NavLink[];
}) {
  return (
    <div>
      <h2>{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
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
          </div>
          <LinkColumn title="Tools" links={FOOTER_TOOLS} />
          <LinkColumn title="Directory" links={DIRECTORY_LINKS} />
          <LinkColumn title={SITE_NAME} links={FOOTER_SITE} />
        </div>
        <div className="ftr-legal">
          <p>
            AreaZips is an independent ZIP code mapping tool. It is not
            affiliated with or endorsed by the USPS. ZIP Code™ is a trademark of
            the USPS.
          </p>
          <p>
            Map shapes are Census ZCTAs, not official USPS delivery areas.
            Distances are straight-line.
          </p>
          <p>
            Data:{" "}
            <Link href="/data-sources/">
              GeoNames (CC BY 4.0), US Census Bureau (TIGER, ACS), HUD
            </Link>
            . Street map tiles © OpenFreeMap, © OpenStreetMap contributors.
          </p>
          <p>
            © {year} {SITE_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
}
