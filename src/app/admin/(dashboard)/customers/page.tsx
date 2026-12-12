import Link from "next/link";
import {
  AdminCard,
  AdminPageHeader,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";

export default async function AdminCustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { orders: true, addresses: true } },
    },
    take: 200,
  });

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        subtitle="Accounts created on the storefront for checkout, addresses, and order history."
      />

      <AdminCard className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Orders</th>
                <th className="px-4 py-3 font-semibold">Addresses</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{customer.name}</p>
                    <p className="text-xs text-white/40">{customer.email}</p>
                  </td>
                  <td className="px-4 py-3 text-white/70">{customer.phone || "—"}</td>
                  <td className="px-4 py-3">
                    {customer._count.orders > 0 ? (
                      <Link
                        href="/admin/orders"
                        className="font-semibold text-[#7eb0ff] hover:underline"
                      >
                        {customer._count.orders}
                      </Link>
                    ) : (
                      <span className="text-white/45">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-white/70">{customer._count.addresses}</td>
                  <td className="px-4 py-3 text-white/50">
                    {customer.createdAt.toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-white/45">
                    No customer accounts yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}
