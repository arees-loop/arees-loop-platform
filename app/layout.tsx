import type { Metadata } from "next";
import { elMessiri, ibmPlexArabic } from "./fonts";
import InitialSplash from "./components/InitialSplash";
import InstallAreesApp from "./components/InstallAreesApp";
import SaudiBusinessVerification from "./components/SaudiBusinessVerification";
import PublicGlobalHeader from "./components/PublicGlobalHeader";
import "./globals.css";

const SITE_URL = "https://www.areestravel-ksa.com";

const SOCIAL_IMAGE =
  `${SITE_URL}/api/og/share?service=general`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "أريس للسفر والسياحة | شركة أريس للحلول المتكاملة",
    template: "%s | أريس للسفر والسياحة",
  },

  description:
    "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. رحلات الطيران والبواخر والفنادق والتأشيرات والبرامج السياحية. للتواصل: 0580091220.",

  alternates: { canonical: "/" },

  applicationName: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",

  authors: [
    {
      name: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",
    },
  ],

  creator: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",

  publisher: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",

  appleWebApp: { capable: true, title: "أريس للسفر", statusBarStyle: "default" },

  icons: {
    icon: [
      {
        url: "/icons/arees-company-app-icon-192.png",
        type: "image/png",
        sizes: "192x192",
      },
      {
        url: "/icons/arees-company-app-icon-512.png",
        type: "image/png",
        sizes: "512x512",
      },
    ],

    apple: [
      {
        url: "/icons/arees-company-app-icon-192.png",
        type: "image/png",
        sizes: "192x192",
      },
    ],
  },

  robots: {
    index: false,
    follow: false,

    googleBot: {
      index: false,
      follow: false,
      noimageindex: false,
    },
  },

  openGraph: {
    type: "website",

    locale: "ar_SA",

    url: SITE_URL,

    siteName: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",

    title: "أريس للسفر والسياحة | شركة أريس للحلول المتكاملة",

    description:
      "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. رحلات الطيران والبواخر والفنادق والتأشيرات والبرامج السياحية. للتواصل: 0580091220.",

    images: [
      {
        url: SOCIAL_IMAGE,

        type: "image/png",

        alt: "أريس للسفر والسياحة في السعودية",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",

    title: "أريس للسفر والسياحة | شركة أريس للحلول المتكاملة",

    description:
      "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. رحلات الطيران والبواخر والفنادق والتأشيرات والبرامج السياحية. للتواصل: 0580091220.",

    images: [SOCIAL_IMAGE],
  },

  other: {
    "theme-color": "#FFFFFF",
    "msapplication-TileColor": "#FFFFFF",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${elMessiri.variable} ${ibmPlexArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <InitialSplash />
        <PublicGlobalHeader />

        {children}

      
        {/* Verification stays accessible without overlaying customer controls on mobile. */}
        <SaudiBusinessVerification />
        <InstallAreesApp />

        {/* Always-visible floating status badge, positioned below the sticky header on every route. */}
        <div className="pointer-events-none fixed left-5 top-[112px] z-[120] md:left-10 md:top-[128px]">
          <div className="flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#073F37]/90 px-2 py-1 shadow-sm backdrop-blur-xl">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
            <span className="whitespace-nowrap text-[9px] font-semibold text-white md:text-[10px]">تحت التطوير</span>
          </div>
        </div>
      </body>
    </html>
  );
}
