import type { Brand as DbBrand, Category as DbCategory, Product as DbProduct } from "@prisma/client";
import type { PickupOffice } from "@/data/checkout";
import { company } from "@/data/company";
import type { Brand, Category, Product } from "@/data/products";

type ProductWithRelations = DbProduct & {
  category: DbCategory;
  brand: DbBrand;
};

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function mapCategory(category: DbCategory): Category {
  return {
    slug: category.slug,
    name: category.name,
    shortName: category.shortName,
    description: category.description,
    icon: category.icon,
  };
}

export function mapBrand(brand: DbBrand): Brand {
  return {
    slug: brand.slug,
    name: brand.name,
  };
}

export function mapProduct(product: ProductWithRelations): Product {
  const images = asStringArray(product.images);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    price: product.price,
    compareAt: product.compareAt ?? undefined,
    category: product.category.slug,
    brand: product.brand.slug,
    brandName: product.brand.name,
    image: product.image,
    images: images.length ? images : undefined,
    badge: product.badge ?? undefined,
    rating: product.rating,
    reviews: product.reviews,
    likes: product.likes,
    featured: product.featured,
    trending: product.trending,
    specs: asStringArray(product.specs),
  };
}

export function mapPickupOffice(office: {
  id: string;
  name: string;
  address: string;
  city: string;
  hours: string;
  phone: string;
  note: string;
}): PickupOffice {
  return {
    id: office.id,
    name: office.name,
    address: office.address,
    city: office.city,
    hours: office.hours,
    phone: office.phone,
    note: office.note,
  };
}

const DEFAULT_HERO_MAIN =
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80";
const DEFAULT_HERO_LEFT =
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=500&q=80";
const DEFAULT_HERO_WATCH =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80";
const DEFAULT_HERO_EARBUDS =
  "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80";

export type StoreCompany = {
  name: string;
  shortName: string;
  tagline: string;
  services: string[];
  location: string;
  addressLine: string;
  streetAddress: string;
  district: string;
  city: string;
  country: string;
  postalCode: string;
  phones: readonly [string, string];
  email: string;
  hours: string;
  deliveryFee: number;
  freeDeliveryMinimum: number;
  logoUrl: string;
  faviconUrl: string;
  bannerTitle: string;
  bannerHint: string;
  footerAbout: string;
  whatsappUrl: string;
  instagramUrl: string;
  seoTitle: string;
  seoDescription: string;
  heroEyebrow: string;
  heroTitleLead: string;
  heroTitleAccent: string;
  heroDescription: string;
  heroCtaLabel: string;
  heroCtaHref: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;
  heroBadge: string;
  heroTrustText: string;
  heroTrustLabels: string[];
  heroImage: string;
  heroImageLeft: string;
  heroImageWatch: string;
  heroImageEarbuds: string;
};

const defaultLogo = "/smartlink-logo.png";

function normalizeWhatsappUrl(raw?: string | null, fallbackPhone?: string) {
  const value = (raw || "").trim();
  if (value) {
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith("wa.me/") || value.startsWith("api.whatsapp.com/")) {
      return `https://${value}`;
    }
    const digits = value.replace(/\D/g, "");
    if (digits.length >= 9) return `https://wa.me/${digits}`;
  }
  const phoneDigits = (fallbackPhone || "").replace(/\D/g, "");
  return phoneDigits.length >= 9 ? `https://wa.me/${phoneDigits}` : "";
}

function normalizeInstagramUrl(raw?: string | null) {
  const value = (raw || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("instagram.com/") || value.startsWith("www.instagram.com/")) {
    return `https://${value}`;
  }
  const handle = value.replace(/^@/, "");
  if (/^[A-Za-z0-9._]+$/.test(handle)) return `https://instagram.com/${handle}`;
  return value;
}

export function mapStoreSetting(setting: {
  name: string;
  shortName: string;
  tagline: string;
  email: string;
  phone1: string;
  phone2: string;
  location: string;
  addressLine: string;
  streetAddress: string;
  district: string;
  city: string;
  country: string;
  postalCode: string;
  hours: string;
  deliveryFee: number;
  freeDeliveryMinimum: number;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  bannerTitle?: string | null;
  bannerHint?: string | null;
  footerAbout?: string | null;
  whatsappUrl?: string | null;
  instagramUrl?: string | null;
  services?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  heroEyebrow?: string | null;
  heroTitleLead?: string | null;
  heroTitleAccent?: string | null;
  heroDescription?: string | null;
  heroCtaLabel?: string | null;
  heroCtaHref?: string | null;
  heroSecondaryCtaLabel?: string | null;
  heroSecondaryCtaHref?: string | null;
  heroBadge?: string | null;
  heroTrustText?: string | null;
  heroTrustLabels?: string | null;
  heroImage?: string | null;
  heroImageLeft?: string | null;
  heroImageWatch?: string | null;
  heroImageEarbuds?: string | null;
}): StoreCompany {
  const services = (setting.services || "Phones, Laptops, Accessories")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const trustLabels = (setting.heroTrustLabels || "RW, EAC, INT")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    name: setting.name,
    shortName: setting.shortName,
    tagline: setting.tagline,
    services: services.length ? services : [...company.services],
    location: setting.location,
    addressLine: setting.addressLine,
    streetAddress: setting.streetAddress,
    district: setting.district,
    city: setting.city,
    country: setting.country,
    postalCode: setting.postalCode,
    phones: [setting.phone1, setting.phone2] as [string, string],
    email: setting.email,
    hours: setting.hours,
    deliveryFee: setting.deliveryFee,
    freeDeliveryMinimum: setting.freeDeliveryMinimum,
    logoUrl: setting.logoUrl || defaultLogo,
    faviconUrl: setting.faviconUrl || setting.logoUrl || defaultLogo,
    bannerTitle: setting.bannerTitle || "International shopping",
    bannerHint: setting.bannerHint || "Same-day / next-day options in Kigali",
    footerAbout:
      setting.footerAbout ||
      `${setting.name} — phones, laptops, and accessories in Kigali. Visit us near Makuza Plaza or shop online in RWF.`,
    whatsappUrl: normalizeWhatsappUrl(setting.whatsappUrl, setting.phone1),
    instagramUrl: normalizeInstagramUrl(setting.instagramUrl),
    seoTitle: setting.seoTitle || "Phones, Laptops & Accessories",
    seoDescription:
      setting.seoDescription ||
      `Shop phones, laptops, and accessories in ${setting.city}, ${setting.country}.`,
    heroEyebrow: setting.heroEyebrow || "Discover. Shop. Upgrade.",
    heroTitleLead: setting.heroTitleLead || "Latest Tech",
    heroTitleAccent: setting.heroTitleAccent || "Gadgets",
    heroDescription:
      setting.heroDescription || "Explore cutting-edge gadgets that upgrade your lifestyle.",
    heroCtaLabel: setting.heroCtaLabel || "Shop now",
    heroCtaHref: setting.heroCtaHref || "/shop",
    heroSecondaryCtaLabel: setting.heroSecondaryCtaLabel || "Pay in installments",
    heroSecondaryCtaHref: setting.heroSecondaryCtaHref || "/installments",
    heroBadge: setting.heroBadge || "New Arrivals",
    heroTrustText: setting.heroTrustText || "Fast Shipping",
    heroTrustLabels: trustLabels.length ? trustLabels : ["RW", "EAC", "INT"],
    heroImage: setting.heroImage || DEFAULT_HERO_MAIN,
    heroImageLeft: setting.heroImageLeft || DEFAULT_HERO_LEFT,
    heroImageWatch: setting.heroImageWatch || DEFAULT_HERO_WATCH,
    heroImageEarbuds: setting.heroImageEarbuds || DEFAULT_HERO_EARBUDS,
  };
}
