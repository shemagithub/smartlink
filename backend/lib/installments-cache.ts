import { unstable_cache } from "next/cache";
import {
  installmentPhones as fallbackPhones,
  type InstallmentPhone,
} from "@/data/installments";
import { prisma } from "@backend/lib/db";

async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("[installments-cache] query failed", error);
    return fallback;
  }
}

export const getCachedInstallmentPhones = unstable_cache(
  async (): Promise<InstallmentPhone[]> =>
    safeQuery(async () => {
      const rows = await prisma.installmentPhone.findMany({
        where: { active: true },
        orderBy: [{ series: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      });
      if (!rows.length) return fallbackPhones;
      return rows.map((row) => ({
        id: row.slug,
        name: row.name,
        series: row.series,
        price: row.price,
      }));
    }, fallbackPhones),
  ["installment-phones"],
  { revalidate: 60, tags: ["installments"] },
);
