import { CartProvider } from "@/components/CartProvider";
import { CustomerProvider } from "@/components/CustomerProvider";
import { DeferredQuickHelp } from "@/components/DeferredQuickHelp";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallmentCatalogProvider } from "@/components/InstallmentCatalogProvider";
import { InternationalBanner } from "@/components/InternationalBanner";
import { LocaleProvider } from "@/components/LocaleProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToastProvider } from "@/components/ToastProvider";
import { getCategories } from "@backend/lib/catalog";
import { getCachedInstallmentPhones } from "@backend/lib/installments-cache";
import { companyTelLinksFrom, getStoreCompany } from "@backend/lib/settings";
import {
  buildLocalBusinessSchema,
  buildOrganizationSchema,
  buildWebsiteSchema,
} from "@/lib/seo";

/** Cache the storefront shell; account/auth routes still go dynamic via cookies(). */
export const revalidate = 60;

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [company, categories, installmentPhones] = await Promise.all([
    getStoreCompany(),
    getCategories(),
    getCachedInstallmentPhones(),
  ]);
  const telLinks = companyTelLinksFrom(company);

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationSchema(company),
      buildLocalBusinessSchema(company),
      buildWebsiteSchema(company),
    ],
  };

  return (
    <>
      <JsonLd data={graph} />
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
