import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AnalyticsScripts } from "@/components/Analytics";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { CookieConsent } from "@/components/CookieConsent";
import { SiteBackground } from "@/components/layout/SiteBackground";
import { FeedbackWidget } from "@/components/feedback/FeedbackWidget";
import { CheckoutRecoveryPrompt } from "@/components/billing/CheckoutRecoveryPrompt";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { SITE } from "@/lib/site";

// Self-hosted DM Sans (variable font, latin). Local file avoids the build-time
// fetch to fonts.googleapis.com that `next/font/google` performs — that fetch is
// blocked/reset on mainland China networks and fails the build.
const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  variable: "--font-dm-sans",
  weight: "400 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    // "Free" and "No Sign-Up" are literally true of the free tier (3/day, no
    // account, no card) and are what every page ranking for these queries leads
    // with. Keep both claims accurate if the free tier ever changes.
    default: `${SEARCH_INTENTS.transcriptGenerator.title} | ReelTranscript`,
    template: "%s | ReelTranscript",
  },
  description: SEARCH_INTENTS.transcriptGenerator.description,
  applicationName: SITE.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    url: SITE.url,
    title: `${SEARCH_INTENTS.transcriptGenerator.title} | ReelTranscript`,
    description: SEARCH_INTENTS.transcriptGenerator.description,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: SITE.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: SEARCH_INTENTS.transcriptGenerator.title,
    description: SEARCH_INTENTS.transcriptGenerator.description,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  verification: {
    other: {
      "msvalidate.01": "8B6A96BA2FC963C2525E07960B1F7D68",
    },
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} antialiased`}>
        <SiteBackground />
        <div className="relative z-10 min-h-screen">{children}</div>
        <AnalyticsTracker />
        <AnalyticsScripts />
        <CookieConsent />
        <CheckoutRecoveryPrompt />
        <FeedbackWidget />
      </body>
    </html>
  );
}
