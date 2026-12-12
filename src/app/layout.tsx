import type { Metadata, Viewport } from "next";
import { Outfit, Space_Grotesk } from "next/font/google";
import { getStoreCompany } from "@backend/lib/settings";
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://smartlink.tech";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#06192d",
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const company = await getStoreCompany();
  const titleDefault = `${company.name} | ${company.seoTitle}`;
  const description =
    company.seoDescription ||
    `${company.name} in ${company.location}. Call ${company.phones[0]} or ${company.phones[1]}.`;
  const logo = company.faviconUrl || company.logoUrl || "/smartlink-logo.png";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: titleDefault,
      template: `%s | ${company.name}`,
    },
    description,
    keywords: [
      company.name,
      company.shortName,
      "electronics shop Kigali",
      "phones Rwanda",
      "laptops Kigali",
      "international shipping East Africa",
      company.district,
    ],
    authors: [{ name: company.name }],
    creator: company.name,
    openGraph: {
      type: "website",
      locale: "en_RW",
      alternateLocale: ["fr_RW", "rw_RW"],
      url: siteUrl,
      siteName: company.name,
      title: titleDefault,
      description: `${company.tagline}. Visit us in ${company.location}.`,
      images: [
        {
          url: company.logoUrl || "/smartlink-logo.png",
          width: 526,
          height: 401,
          alt: `${company.name} Logo`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: titleDefault,
      description: `${company.tagline}. ${company.location}.`,
      images: [company.logoUrl || "/smartlink-logo.png"],
    },
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: "/",
      languages: {
        en: "/",
        fr: "/",
        rw: "/",
      },
    },
    icons: {
      icon: [{ url: logo, type: "image/png" }],
      shortcut: logo,
      apple: [{ url: logo }],
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
