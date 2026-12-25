import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SiteAnnouncementBanner } from "@/components/site-announcement-banner";
import { SeoConversionBar } from "@/components/seo-conversion-bar";
import { JsonLd } from "@/components/json-ld";
import { LocaleProvider } from "@/lib/locale-context";
import { isHolidaySeason } from "@/lib/holiday-season";
import {
  CORE_SEO_KEYWORDS,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
} from "@/lib/seo";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#008751",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "VoteTrace Nigeria | 2027 Election Evidence & Transparency",
    template: "%s | VoteTrace Nigeria",
  },
  description:
    "Track citizen-documented Form EC8A results across Nigeria's 176,846 polling units, verify SHA-256 proofs, and compare official INEC collation records.",
  keywords: CORE_SEO_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/blog/rss.xml",
    },
  },
  icons: isHolidaySeason()
    ? {
        icon: [
          { url: "/icons/holiday-icon.svg?v=2", type: "image/svg+xml" },
          { url: "/icons/holiday-favicon.ico?v=2", sizes: "48x48", type: "image/x-icon" },
          { url: "/icons/holiday-icon-48.png?v=2", sizes: "48x48", type: "image/png" },
          { url: "/icons/holiday-icon-96.png?v=2", sizes: "96x96", type: "image/png" },
          { url: "/icons/holiday-icon-192.png?v=2", sizes: "192x192", type: "image/png" },
          { url: "/icons/holiday-icon-32.png?v=2", sizes: "32x32", type: "image/png" },
        ],
        shortcut: [{ url: "/icons/holiday-favicon.ico?v=2", type: "image/x-icon" }],
        apple: [{ url: "/icons/holiday-icon-192.png?v=2", sizes: "192x192", type: "image/png" }],
      }
    : {
        icon: [
          { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
          { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" },
          { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
          { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { url: "/icon.svg", type: "image/svg+xml" },
          { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
        ],
        shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }],
        apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
      },
  openGraph: {
    title: "VoteTrace Nigeria | 2027 Election Evidence & Transparency",
    description:
      "Track citizen-documented Form EC8A results across Nigeria's 176,846 polling units, verify SHA-256 proofs, and compare official INEC collation records.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_NG",
    type: "website",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "VoteTrace Nigeria Index Fingerprint Emblem and 2027 Citizen Election Transparency Ledger",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VoteTrace Nigeria | 2027 Election Evidence & Transparency",
    description:
      "Track citizen-documented Form EC8A results across Nigeria's 176,846 polling units, verify SHA-256 proofs, and compare official INEC collation records.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-vt-canvas font-sans text-vt-white antialiased flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-feature focus:bg-vt-flag focus:px-4 focus:py-2.5 focus:font-mono focus:text-xs focus:font-bold focus:uppercase focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <JsonLd data={[buildOrganizationJsonLd(), buildWebsiteJsonLd()]} />
        <LocaleProvider>
          <SiteHeader />
          <SiteAnnouncementBanner />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <SeoConversionBar />
        </LocaleProvider>
      </body>
    </html>
  );
}
