import Link from "next/link";
import { Logo } from "./Logo";
import { MainNav } from "./MainNav";
import { SmartHeader } from "./SmartHeader";
import { ThemeToggle } from "./ThemeToggle";

/** Site header (scrolls away, returns on scroll up; see SmartHeader): logo, main nav, tool buttons, menu and theme toggle. */
export function Header() {
  return (
    <SmartHeader>
      <div className="wrap hdr-row">
        <Logo />
        <MainNav
          actions={
            <div className="hdr-cta">
              <Link className="btn btn-outline" href="/zip-code-distance/">
                ZIP distance
              </Link>
              <Link className="btn btn-brand" href="/#tool">
                Radius tool
              </Link>
            </div>
          }
        />
        <ThemeToggle />
      </div>
    </SmartHeader>
  );
}
