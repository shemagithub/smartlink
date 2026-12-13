import type { Metadata, Viewport } from "next";
import { Outfit, Space_Grotesk } from "next/font/google";
import { getStoreCompany } from "@backend/lib/settings";
import {
  GoogleTag,
  GoogleTagNoscript,
} from "@/components/analytics/GoogleTag";
import {
  absoluteAssetUrl,
  buildRobotsIndexable,
  getGoogleSiteVerification,
  getSiteUrl,
  storeKeywords,
} from "@/lib/seo";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#06192d",
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const company = await getStoreCompany();
  const siteUrl = getSiteUrl();
  const titleDefault = `${company.name} | ${company.seoTitle}`;
  const description =
    company.seoDescription ||
    `Buy phones, laptops, and accessories in ${company.city}, Rwanda. Visit ${company.name} near Makuza Plaza or shop online with MoMo checkout in RWF. Call ${company.phones[0]}.`;
  const logo = absoluteAssetUrl(company.faviconUrl || company.logoUrl || "/smartlink-logo.png");
  const ogImage = absoluteAssetUrl(company.logoUrl || "/smartlink-logo.png");

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: titleDefault,
      template: `%s | ${company.name}`,
    },
    description,
    applicationName: company.shortName,
    keywords: storeKeywords(company),
    authors: [{ name: company.name, url: siteUrl }],
    creator: company.name,
    publisher: company.name,
    category: "shopping",
    formatDetection: {
      telephone: true,
      email: true,
      address: true,
    },
    openGraph: {
      type: "website",
      locale: "en_RW",
      alternateLocale: ["fr_RW", "rw_RW"],
      url: siteUrl,
      siteName: company.name,
      title: titleDefault,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${company.name} — electronics in ${company.city}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: titleDefault,
      description,
      images: [ogImage],
    },
    robots: buildRobotsIndexable(true),
    // Page-level metadata should set its own canonical; avoid forcing "/" here.
    icons: {
      icon: [{ url: logo, type: "image/png" }],
      shortcut: logo,
      apple: [{ url: logo }],
    },
    verification: {
      google: getGoogleSiteVerification(),
      other: process.env.BING_SITE_VERIFICATION?.trim()
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION.trim() }
        : undefined,
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-RW"
      className={`${outfit.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <head>
        {/* Inline so width cannot be lost to stale Tailwind/Turbopack CSS chunks */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              .sl-width{
                box-sizing:border-box;
                width:100%;
                max-width:82rem!important;
                margin-left:auto!important;
                margin-right:auto!important;
                padding-left:1rem;
                padding-right:1rem;
              }
              @media (min-width:640px){
                .sl-width{padding-left:1.5rem;padding-right:1.5rem;}
              }
              @media (min-width:1024px){
                .sl-width{padding-left:2rem;padding-right:2rem;}
              }
            `,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <GoogleTagNoscript />
        <GoogleTag />
        {children}
      </body>
    </html>
  );
}
