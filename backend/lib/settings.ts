import { unstable_cache } from "next/cache";
import { cache } from "react";
import {
  DELIVERY_FEE,
  FREE_DELIVERY_MINIMUM,
  pickupOffices as fallbackOffices,
  type PickupOffice,
} from "@/data/checkout";
import { company as fallbackCompany } from "@/data/company";
import { prisma } from "@backend/lib/db";
import { mapPickupOffice, mapStoreSetting, type StoreCompany } from "@backend/lib/mappers";

const fallbackStore: StoreCompany = mapStoreSetting({
  ...fallbackCompany,
  phone1: fallbackCompany.phones[0],
  phone2: fallbackCompany.phones[1],
  deliveryFee: DELIVERY_FEE,
  freeDeliveryMinimum: FREE_DELIVERY_MINIMUM,
  services: fallbackCompany.services.join(", "),
  logoUrl: "/smartlink-logo.png",
  faviconUrl: "/smartlink-logo.png",
});

const loadStoreCompany = unstable_cache(
  async (): Promise<StoreCompany> => {
    try {
      const setting = await prisma.storeSetting.findUnique({ where: { id: "main" } });
      if (!setting) return fallbackStore;
      return mapStoreSetting(setting);
    } catch (error) {
      console.error("[settings]", error);
      return fallbackStore;
    }
  },
  ["store-company"],
  { revalidate: 60, tags: ["settings"] },
);

const loadPickupOffices = unstable_cache(
  async (): Promise<PickupOffice[]> => {
    try {
      const rows = await prisma.pickupOffice.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" },
      });
      return rows.length ? rows.map(mapPickupOffice) : fallbackOffices;
    } catch (error) {
      console.error("[settings]", error);
      return fallbackOffices;
    }
  },
  ["pickup-offices"],
  { revalidate: 60, tags: ["settings"] },
);

export const getStoreCompany = cache(async (): Promise<StoreCompany> => {
  return loadStoreCompany();
});

export const getPickupOffices = cache(async (): Promise<PickupOffice[]> => {
  return loadPickupOffices();
});

export async function getCheckoutConfig() {
  const { getDeliveryZones } = await import("@backend/lib/delivery");
  const [company, offices, deliveryZones] = await Promise.all([
    getStoreCompany(),
    getPickupOffices(),
    getDeliveryZones(),
  ]);
  return {
    company,
    offices,
    deliveryFee: company.deliveryFee,
    freeDeliveryMinimum: company.freeDeliveryMinimum,
    deliveryZones,
  };
}

export function companyTelLinksFrom(company: StoreCompany) {
  return company.phones.map((phone) => `tel:${phone.replace(/\s+/g, "")}`);
}

export function withCacheBust(url: string, version?: string | number | Date) {
  if (!url) return "/smartlink-logo.png";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const stamp =
    version instanceof Date
      ? version.getTime()
      : version
        ? String(version)
        : "";
  if (!stamp) return url;
  return `${url}${url.includes("?") ? "&" : "?"}v=${stamp}`;
}
