import { unstable_cache } from "next/cache";
import { cache } from "react";
import {
  computeShippingFee,
  findZoneFee,
  RWANDA_DELIVERY_ZONES,
} from "@/data/delivery-zones";
import { DELIVERY_FEE, FREE_DELIVERY_MINIMUM } from "@/data/checkout";
import { prisma } from "@backend/lib/db";

export type DeliveryZonePublic = {
  district: string;
  province: string;
  fee: number;
};

async function getDeliveryDefaults() {
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "main" },
      select: { deliveryFee: true, freeDeliveryMinimum: true },
    });
    return {
      deliveryFee: setting?.deliveryFee ?? DELIVERY_FEE,
      freeDeliveryMinimum: setting?.freeDeliveryMinimum ?? FREE_DELIVERY_MINIMUM,
    };
  } catch {
    return {
      deliveryFee: DELIVERY_FEE,
      freeDeliveryMinimum: FREE_DELIVERY_MINIMUM,
    };
  }
}

const loadDeliveryZones = unstable_cache(
  async (): Promise<DeliveryZonePublic[]> => {
    try {
      const rows = await prisma.deliveryZone.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { district: "asc" }],
        select: { district: true, province: true, fee: true },
      });
      if (rows.length > 0) return rows;
    } catch (error) {
      console.error("[delivery-zones]", error);
    }
    return RWANDA_DELIVERY_ZONES.map(({ district, province, fee }) => ({
      district,
      province,
      fee,
    }));
  },
  ["delivery-zones"],
  { revalidate: 60, tags: ["delivery-zones", "settings"] },
);

export const getDeliveryZones = cache(async () => loadDeliveryZones());

export async function resolveDeliveryFee(district: string) {
  const [zones, defaults] = await Promise.all([
    getDeliveryZones(),
    getDeliveryDefaults(),
  ]);
  return findZoneFee(zones, district, defaults.deliveryFee);
}

export async function resolveShippingAmount(input: {
  method: "pickup" | "delivery";
  subtotal: number;
  district?: string | null;
}) {
  const [zones, defaults] = await Promise.all([
    getDeliveryZones(),
    getDeliveryDefaults(),
  ]);
  return computeShippingFee({
    method: input.method,
    subtotal: Math.round(input.subtotal),
    district: input.district || "",
    zones,
    fallbackFee: defaults.deliveryFee,
    freeDeliveryMinimum: defaults.freeDeliveryMinimum,
  });
}

export async function ensureDeliveryZonesSeeded() {
  try {
    const count = await prisma.deliveryZone.count();
    if (count > 0) return count;

    await prisma.deliveryZone.createMany({
      data: RWANDA_DELIVERY_ZONES.map((zone) => ({
        district: zone.district,
        province: zone.province,
        fee: zone.fee,
        sortOrder: zone.sortOrder,
        active: true,
      })),
      skipDuplicates: true,
    });
    return RWANDA_DELIVERY_ZONES.length;
  } catch (error) {
    console.error("[ensureDeliveryZonesSeeded]", error);
    throw error;
  }
}
