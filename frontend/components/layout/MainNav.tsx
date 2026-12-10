"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/Icon";
import { isCurrentPath } from "@/lib/ui/nav";
import { MAIN_NAV } from "@/lib/site";

const NAV_ID = "main-nav";

/**
 * Main navigation + mobile menu button. `actions` (the header buttons) sit
 * between them, as in the approved design. Below 1060px the nav becomes a
 * drop-down opened by the menu button; Esc closes it and returns focus.
 */
export function MainNav({ actions }: { actions: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // The nav comes before the menu button in the page, so Tab after opening
  // would skip it: move focus to the first link (GUI audit #21).
  useEffect(() => {
    if (open) navRef.current?.querySelector("a")?.focus();
  }, [open]);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === "Escape" && open) {
      setOpen(false);
      buttonRef.current?.focus();
    }
  }

  return (
    <>
      <nav
        ref={navRef}
        id={NAV_ID}
        className={open ? "nav is-open" : "nav"}
        aria-label="Main"
        onKeyDown={closeOnEscape}
      >
        {MAIN_NAV.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={
              isCurrentPath(pathname, link.href) ? "page" : undefined
            }
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      {actions}
      <button
        ref={buttonRef}
        className="icon-btn menu-btn"
        type="button"
        aria-controls={NAV_ID}
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((isOpen) => !isOpen)}
        onKeyDown={closeOnEscape}
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
    </>
  );
}
