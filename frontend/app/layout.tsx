import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@/components/analytics/Analytics";
import { ConsentBanner } from "@/components/analytics/ConsentBanner";
import { JsonLd } from "@/components/ui/JsonLd";
import { GA_ENABLED, GA_ID } from "@/lib/analytics/config";
import { BackToTop } from "@/components/layout/BackToTop";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";
import { siteJsonLd } from "@/lib/json-ld";
import {
  INDEXING_ENABLED,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  THEME_COLOR,
  THEME_COLOR_DARK,
} from "@/lib/site";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from our own domain.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: "/site.webmanifest",
  robots: INDEXING_ENABLED
    ? { index: true, follow: true }
    : { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR_DARK },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is added by theme-init.js before React loads, hence suppressHydrationWarning.
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrains.variable}`}
      // base.css sets smooth scrolling; this tells Next.js to turn it off
      // while it scrolls on page changes (Next.js 16 warning otherwise).
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Must block rendering (no async/defer): sets the theme before first paint. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/js/theme-init.js" />
        {/* Consent Mode defaults must exist before gtag.js loads (GA builds only). */}
        {GA_ENABLED ? (
          // eslint-disable-next-line @next/next/no-sync-scripts
          <script src="/js/consent-init.js" />
        ) : null}
        <JsonLd data={siteJsonLd()} />
      </head>
      <body>
        <SkipLink />
        <Header />
        <main id="main" className="wrap">
          {children}
        </main>
        <Footer />
        <BackToTop />
        {GA_ENABLED ? (
          <>
            <Analytics gaId={GA_ID} />
            <ConsentBanner />
          </>
        ) : null}
      </body>
    </html>
  );
}
