import Link from "next/link";
import { Logo } from "./Logo";
import { MainNav } from "./MainNav";
import { ThemeToggle } from "./ThemeToggle";

/** Sticky site header: logo, main nav, tool buttons, menu and theme toggle. */
export function Header() {
  return (
    <header className="hdr">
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
    </header>
  );
}
