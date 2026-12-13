import type { Metadata } from "next";
import type { StoreCompany } from "@backend/lib/mappers";

export const DEFAULT_SITE_URL = "https://smartlink.rw";

/** Google Search Console HTML-tag verification for smartlink.rw */
export const DEFAULT_GOOGLE_SITE_VERIFICATION =
  "8FCFkguXKZIYE6IBclFAZUJSRudQPgiImMPNUbWfyZU";

/** Google Tag Manager / Analytics container */
export const DEFAULT_GTM_ID = "GTM-56N2PFJC";

export function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL;
  return raw.replace(/\/$/, "");
}

export function getGoogleSiteVerification() {
  return (
    process.env.GOOGLE_SITE_VERIFICATION?.trim() ||
    DEFAULT_GOOGLE_SITE_VERIFICATION
  );
}

export function getGtmId() {
  const raw =
    process.env.NEXT_PUBLIC_GTM_ID?.trim() ||
    process.env.GTM_ID?.trim() ||
    DEFAULT_GTM_ID;
  if (!raw || raw === "off" || raw === "false") return "";
  return raw;
}

export function absoluteUrl(path = "/") {
  const site = getSiteUrl();
  if (!path || path === "/") return site;
  return path.startsWith("http") ? path : `${site}${path.startsWith("/") ? path : `/${path}`}`;
}

export function absoluteAssetUrl(url: string) {
  if (!url) return absoluteUrl("/smartlink-logo.png");
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return absoluteUrl(url);
}

/** Approximate store pin near Makuza Plaza, Nyarugenge, Kigali */
export const STORE_GEO = {
  latitude: -1.9536,
  longitude: 30.0605,
} as const;

export function storeKeywords(company: StoreCompany): string[] {
  return [
    company.name,
    company.shortName,
    "electronics shop Kigali",
    "buy phones Kigali",
    "laptops Rwanda",
    "iPhone installment Rwanda",
    "Samsung phones Kigali",
    "accessories Nyarugenge",
    "Makuza Plaza electronics",
    "MoMo checkout Rwanda",
    company.district,
    company.city,
    company.country,
    ...company.services.map((s) => `${s} ${company.city}`),
  ];
}

export function toAbsoluteImage(url: string) {
  return absoluteAssetUrl(url);
}

export function buildRobotsIndexable(index = true): Metadata["robots"] {
  return {
    index,
    follow: index,
    googleBot: {
      index,
      follow: index,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  };
}

export function jsonLdScript(data: Record<string, unknown> | Record<string, unknown>[]) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildOrganizationSchema(company: StoreCompany) {
  const logo = absoluteAssetUrl(company.logoUrl);
  const sameAs = [company.whatsappUrl, company.instagramUrl].filter(Boolean);
  return {
    "@type": "Organization",
    "@id": `${getSiteUrl()}/#organization`,
    name: company.name,
    alternateName: company.shortName,
    url: getSiteUrl(),
    logo: {
      "@type": "ImageObject",
      url: logo,
    },
    email: company.email,
    telephone: company.phones[0],
    sameAs,
  };
}

export function buildLocalBusinessSchema(company: StoreCompany) {
  const logo = absoluteAssetUrl(company.logoUrl);
  const sameAs = [company.whatsappUrl, company.instagramUrl].filter(Boolean);
  return {
    "@type": ["ElectronicsStore", "LocalBusiness"],
    "@id": `${getSiteUrl()}/#localbusiness`,
    name: company.name,
    alternateName: company.shortName,
    description: company.seoDescription || company.footerAbout,
    url: getSiteUrl(),
    logo,
    image: [logo],
    email: company.email,
    telephone: company.phones[0],
    sameAs,
    priceRange: "RWF",
    currenciesAccepted: "RWF",
    paymentAccepted: "Mobile Money, Card, Cash",
    address: {
      "@type": "PostalAddress",
      streetAddress: company.streetAddress,
      addressLocality: company.city,
      addressRegion: company.district,
      postalCode: company.postalCode,
      addressCountry: "RW",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: STORE_GEO.latitude,
      longitude: STORE_GEO.longitude,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "08:00",
        closes: "19:00",
      },
    ],
    areaServed: [
      { "@type": "Country", name: "Rwanda" },
      { "@type": "Country", name: "Kenya" },
      { "@type": "Country", name: "Uganda" },
      { "@type": "Country", name: "Tanzania" },
      "East Africa",
    ],
    availableLanguage: ["English", "French", "Kinyarwanda"],
    hasMap: `https://www.google.com/maps/search/?api=1&query=${STORE_GEO.latitude},${STORE_GEO.longitude}`,
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: company.phones[0],
        contactType: "customer service",
        areaServed: "RW",
        availableLanguage: ["English", "French", "Kinyarwanda"],
      },
      {
        "@type": "ContactPoint",
        telephone: company.phones[1],
        contactType: "sales",
        areaServed: "RW",
        availableLanguage: ["English", "Kinyarwanda"],
      },
    ],
    parentOrganization: { "@id": `${getSiteUrl()}/#organization` },
  };
}

export function buildWebsiteSchema(company: StoreCompany) {
  return {
    "@type": "WebSite",
    "@id": `${getSiteUrl()}/#website`,
    url: getSiteUrl(),
    name: company.name,
    description: company.seoDescription,
    publisher: { "@id": `${getSiteUrl()}/#organization` },
    inLanguage: "en-RW",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${getSiteUrl()}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbSchema(
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildProductSchema(input: {
  name: string;
  description: string;
  images: string[];
  sku: string;
  brand: string;
  price: number;
  rating: number;
  reviewCount: number;
  path: string;
  categoryName?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    image: input.images.map(absoluteAssetUrl),
    sku: input.sku,
    category: input.categoryName,
    brand: {
      "@type": "Brand",
      name: input.brand,
    },
    url: absoluteUrl(input.path),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(input.path),
      priceCurrency: "RWF",
      price: input.price.toFixed(0),
      priceValidUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60)
        .toISOString()
        .slice(0, 10),
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "Smart Link Technologies",
        url: getSiteUrl(),
      },
    },
    aggregateRating:
      input.reviewCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: input.rating,
            reviewCount: input.reviewCount,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  };
}

export function buildFaqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export const INSTALLMENT_FAQS = [
  {
    question: "Can I buy an iPhone on installment in Kigali?",
    answer:
      "Yes. Smart Link Technologies offers iPhone installment plans in Kigali with clear weekly or monthly schedules. Use the installment calculator on this page, then confirm your plan in-store near Makuza Plaza or via WhatsApp.",
  },
  {
    question: "How does iPhone top-up or trade-in work?",
    answer:
      "Trade in your current iPhone toward a newer model. Upload About and Parts & Service screenshots in the top-up tool, get an estimated credit, and complete the upgrade with our Kigali team.",
  },
  {
    question: "Do you accept Mobile Money payments in Rwanda?",
    answer:
      "Yes. Checkout supports XentriPay Mobile Money and cards in RWF for online orders, with local pickup available at our Nyarugenge store.",
  },
  {
    question: "Where is Smart Link Technologies located?",
    answer:
      "We are in Kigali - Nyarugenge, near Makuza Plaza (RN3). Open Mon–Sat 8:00 AM – 7:00 PM. Call +250 781 111 371 or +250 796 340 307.",
  },
] as const;
