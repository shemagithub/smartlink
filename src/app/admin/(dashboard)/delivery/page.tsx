import {
  saveDeliveryZonesAction,
  seedDeliveryZonesAction,
} from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  SubmitButton,
} from "@/components/admin/AdminShell";
import { ensureDeliveryZonesSeeded } from "@backend/lib/delivery";
import { prisma } from "@backend/lib/db";
import { formatRwf } from "@backend/lib/format";

export default async function AdminDeliveryPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; seeded?: string }>;
}) {
  const params = await searchParams;

  let zones: Awaited<ReturnType<typeof prisma.deliveryZone.findMany>> = [];
  let zonesError: string | null = null;
  try {
    await ensureDeliveryZonesSeeded();
    zones = await prisma.deliveryZone.findMany({
      orderBy: [{ sortOrder: "asc" }, { district: "asc" }],
    });
  } catch (error) {
    console.error("[admin/delivery] zones", error);
    zonesError =
      "Delivery zones table is missing. On SSH run `npx prisma db push --schema backend/prisma/schema.prisma`, then restart web.";
  }

  const byProvince = zones.reduce<Record<string, typeof zones>>((acc, zone) => {
    (acc[zone.province] ||= []).push(zone);
    return acc;
  }, {});

  return (
    <div>
      <AdminPageHeader
        title="Delivery by district"
        subtitle="Set delivery fees per Rwanda district. Checkout uses the customer district to calculate shipping."
      />

      {zonesError ? (
        <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {zonesError}
        </p>
      ) : null}

      {params.saved ? (
        <p className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          Delivery fees saved. Storefront checkout will use the new amounts.
        </p>
      ) : null}
      {params.seeded ? (
        <p className="mb-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          Default district list loaded.
        </p>
      ) : null}

      {zones.length === 0 ? (
        <AdminCard>
          <p className="text-sm text-white/60">
            No delivery zones yet. Load the Rwanda district list to start editing fees.
          </p>
          <form action={seedDeliveryZonesAction} className="mt-4">
            <SubmitButton>Load Rwanda districts</SubmitButton>
          </form>
        </AdminCard>
      ) : (
        <form action={saveDeliveryZonesAction} className="space-y-6">
          {Object.entries(byProvince).map(([province, list]) => (
            <AdminCard key={province}>
              <h2 className="font-display text-lg font-bold text-white">{province}</h2>
              <p className="mt-1 text-sm text-white/45">
                {list.length} districts · edit fee in RWF
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-white/45">
                      <th className="py-2 pr-3 font-medium">District</th>
                      <th className="py-2 pr-3 font-medium">Fee (RWF)</th>
                      <th className="py-2 font-medium">Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((zone) => (
                      <tr key={zone.id} className="border-b border-white/5">
                        <td className="py-3 pr-3 font-medium text-white">
                          {zone.district}
                          <span className="mt-0.5 block text-xs font-normal text-white/35">
                            Current {formatRwf(zone.fee)}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <input
                            type="number"
                            name={`fee_${zone.id}`}
                            min={0}
                            step={500}
                            defaultValue={zone.fee}
                            className="w-32 rounded-xl border border-white/10 bg-[#111d31] px-3 py-2 text-white outline-none focus:border-[#2f6fed]"
                            required
                          />
                        </td>
                        <td className="py-3">
                          <label className="inline-flex items-center gap-2 text-white/70">
                            <input
                              type="checkbox"
                              name={`active_${zone.id}`}
                              defaultChecked={zone.active}
                              className="h-4 w-4 rounded border-white/20 bg-[#111d31]"
                            />
                            On
                          </label>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          ))}

          <div className="flex flex-wrap gap-3">
            <SubmitButton>Save district fees</SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
