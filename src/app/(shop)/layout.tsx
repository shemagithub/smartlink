import { CartProvider } from "@/components/CartProvider";
import { CustomerProvider } from "@/components/CustomerProvider";
import { DeferredQuickHelp } from "@/components/DeferredQuickHelp";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallmentCatalogProvider } from "@/components/InstallmentCatalogProvider";
import { InternationalBanner } from "@/components/InternationalBanner";
import { LocaleProvider } from "@/components/LocaleProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { ToastProvider } from "@/components/ToastProvider";
import { getCategories } from "@backend/lib/catalog";
import { getCachedInstallmentPhones } from "@backend/lib/installments-cache";
import { companyTelLinksFrom, getStoreCompany } from "@backend/lib/settings";

/** Cache the storefront shell; account/auth routes still go dynamic via cookies(). */
export const revalidate = 60;

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [company, categories, installmentPhones] = await Promise.all([
    getStoreCompany(),
    getCategories(),
    getCachedInstallmentPhones(),
  ]);
  const telLinks = companyTelLinksFrom(company);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://smartlink.tech";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ElectronicsStore",
    name: company.name,
    description: `${company.name} — ${company.tagline}. Located in ${company.location}. Serving Rwanda, East Africa, and international customers.`,
    url: siteUrl,
    logo: company.logoUrl.startsWith("http")
      ? company.logoUrl
      : `${siteUrl}${company.logoUrl}`,
    image: company.logoUrl.startsWith("http")
      ? company.logoUrl
      : `${siteUrl}${company.logoUrl}`,
    priceRange: "RWF",
    telephone: company.phones[0],
    address: {
      "@type": "PostalAddress",
      streetAddress: company.streetAddress,
      addressLocality: company.city,
      addressRegion: company.district,
      postalCode: company.postalCode,
      addressCountry: "RW",
    },
    openingHours: company.hours,
    areaServed: ["RW", "KE", "UG", "TZ", "Worldwide"],
    availableLanguage: ["English", "French", "Kinyarwanda"],
    makesOffer: [...company.services],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <LocaleProvider>
        <CustomerProvider>
          <CartProvider>
            <InstallmentCatalogProvider phones={installmentPhones}>
              <ToastProvider>
                <InternationalBanner
                  title={company.bannerTitle}
                  hint={company.bannerHint}
                />
                <Header company={company} categories={categories} telLinks={telLinks} />
                <main
                  id="main-content"
                  className="flex-1 pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] md:pb-0"
                >
                  {children}
                </main>
                <Footer company={company} categories={categories} telLinks={telLinks} />
                <MobileBottomNav />
                <DeferredQuickHelp company={company} telLinks={telLinks} />
              </ToastProvider>
            </InstallmentCatalogProvider>
          </CartProvider>
        </CustomerProvider>
      </LocaleProvider>
    </>
  );
}
