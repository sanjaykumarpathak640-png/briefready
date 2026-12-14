import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@fontsource/hind/devanagari-400.css";
import "@fontsource/hind/devanagari-600.css";
import "./globals.css";

/* Self-hosted fonts (SIL Open Font License, see src/fonts). next/font preloads them and
   sizes the fallback font to match, so text does not jump when they load. */
const hind = localFont({
  src: [
    { path: "../fonts/hind-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/hind-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/hind-latin-600-normal.woff2", weight: "600" },
    { path: "../fonts/hind-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-hind",
  display: "swap",
});
const bricolage = localFont({
  src: "../fonts/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});
const kalam = localFont({
  src: [
    { path: "../fonts/kalam-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/kalam-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-kalam",
  display: "swap",
  preload: false,
});

const SITE = "https://sanjaykumarpathak640-png.github.io/briefready/";
const DESCRIPTION =
  "Paste a client request and get a draft brief that separates Confirmed, Unclear and Missing details, with verified quotes and copy-ready client questions. No quote, no claim.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "BriefReady · Turn vague client requests into honest briefs",
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "BriefReady",
    title: "BriefReady · Your client wrote “jaldi”. You need a date.",
    description: DESCRIPTION,
    images: [{ url: `${SITE}og.png`, width: 1200, height: 630, alt: "BriefReady marks a client message as confirmed, unclear and missing" }],
  },
  twitter: { card: "summary_large_image", title: "BriefReady", description: DESCRIPTION, images: [`${SITE}og.png`] },
};

export const viewport: Viewport = { themeColor: "#17192b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hind.variable} ${bricolage.variable} ${kalam.variable}`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
