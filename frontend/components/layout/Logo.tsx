import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** The "A" monogram (variant 1, Classic dot). Same shapes as app/icon.svg. */
export function LogoMark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="logo-mark-bg" width="64" height="64" rx="14" />
      <path d="M11 54 L27 10 H37 L53 54 H43 L32 22 L21 54 Z" fill="#FFFFFF" />
      <circle className="logo-mark-dot" cx="32" cy="42" r="6.5" />
    </svg>
  );
}

/** Mark + wordmark, linking home. Used in header and footer. */
export function Logo() {
  return (
    <Link className="logo" href="/" aria-label={`${SITE_NAME} home`}>
      <LogoMark />
      <span className="logo-word">{SITE_NAME}</span>
    </Link>
  );
}
