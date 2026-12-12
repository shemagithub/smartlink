import Link from "next/link";
import { AdminCard, AdminPageHeader, StatusBadge } from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";
import { formatDate, formatRwf, paymentLabel } from "@backend/lib/format";

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        subtitle="Checkout orders with XentriPay payment status."
      />

      <AdminCard className="overflow-hidden p-0">
        {orders.length === 0 ? (
          <p className="p-5 text-sm text-white/45">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 font-semibold">Pay</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Fulfillment</th>
                  <th className="px-4 py-3 font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-white hover:text-[#8eb6ff]"
                      >
                        {order.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-white/90">{order.contactName}</div>
                      <div className="text-xs text-white/40">{order.contactPhone}</div>
                    </td>
                    <td className="px-4 py-3 capitalize text-white/70">{order.method}</td>
                    <td className="px-4 py-3">
                      <div className="text-white/85">{paymentLabel(order.paymentStatus)}</div>
                      <div className="text-xs uppercase text-white/40">
                        {order.paymentMethod || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-white/70">{order.items.length}</td>
                    <td className="px-4 py-3 text-white/85">{formatRwf(order.total)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-white/40">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
