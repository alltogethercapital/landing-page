import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { type ReactNode } from "react";
import { SiteSearch } from "@/components/site-search";
import { SiteAppearance } from "@/components/site-appearance";
import { buildSearchIndex } from "@/lib/search";
import { SITE_FAVICONS, SITE_THEME_SCRIPT } from "@/lib/site-theme";
import { pageTitle } from "@/lib/page-metadata";
import { PageTransitions } from "@/components/page-transitions";
import { SiteFrame } from "@/components/site-frame";
import "./globals.css";
import "./lp-release.css";
import "./site-rails.css";
import "./site-typography.css";
import "./landing.css";
import "./company-logos.css";
import "./site-identity.css";
import "./compact.css";
import "./transitions.css";
import "./portfolio-grid.css";
import "./cohesion.css";
import "./msc-table.css";
import "./responsive.css";
import "./site-nav-groups.css";
import "./site-frame.css";

const atlasTypewriter = localFont({
  variable: "--font-atlas-typewriter",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "SF Mono", "Consolas", "monospace"],
  src: [
    {
      path: "./fonts/paradigm/AtlasTypewriter-Light-Web.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-LightItalic-Web.woff2",
      weight: "300",
      style: "italic",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-Regular-Web.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-RegularItalic-Web.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-Medium-Web.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-MediumItalic-Web.woff2",
      weight: "500",
      style: "italic",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-Bold-Web.woff2",
      weight: "800",
      style: "normal",
    },
    {
      path: "./fonts/paradigm/AtlasTypewriter-BoldItalic-Web.woff2",
      weight: "800",
      style: "italic",
    },
  ],
});

const orbitron = localFont({
  src: "../../public/fonts/type-lab/orbitron.woff2",
  variable: "--font-orbitron",
  weight: "400 900",
  style: "normal",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

const chakraPetch = localFont({
  src: "../../public/fonts/type-lab/chakra-petch.woff2",
  variable: "--font-chakra-petch",
  weight: "400",
  style: "normal",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

const sourceSans = localFont({
  src: "../../public/fonts/type-lab/source-sans-3.woff2",
  variable: "--font-source-sans",
  weight: "200 900",
  style: "normal",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

// metadataBase is required so Next.js can resolve the opengraph-image
// route to an absolute URL in the rendered og:image meta tag.
const SITE_URL = "https://machinespirit.com";
const SITE_TITLE = pageTitle("Home");
const SITE_DESCRIPTION =
  "Machine Spirit Capital backs the founders creating and stewarding the hard frontier across AI, defense, energy, robotics, semiconductors, and space—so technology serves human flourishing.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: "Machine Spirit Capital",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  icons: {
    icon: [
      { url: SITE_FAVICONS.light.svg, type: "image/svg+xml" },
      { url: SITE_FAVICONS.light.png, sizes: "32x32", type: "image/png" },
    ],
    apple: { url: SITE_FAVICONS.light.apple, sizes: "180x180" },
  },
};

// Edge-to-edge on notched phones; safe-area insets are handled in responsive.css.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-site-theme="light"
      suppressHydrationWarning
      className={`${atlasTypewriter.variable} h-full antialiased`}
    >
      <head>
        <script id="site-theme" dangerouslySetInnerHTML={{ __html: SITE_THEME_SCRIPT }} />
      </head>
      <body className={`${orbitron.variable} ${chakraPetch.variable} ${sourceSans.variable} min-h-full`}>
        <SiteAppearance />
        <PageTransitions />
        <SiteSearch index={buildSearchIndex()} />
        {children}
        <SiteFrame />
      </body>
    </html>
  );
}
