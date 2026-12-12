import Link from "next/link";
import {
  AdminButton,
  AdminCard,
  AdminPageHeader,
  AdminStat,
  StatusBadge,
} from "@/components/admin/AdminShell";
import {
  IconBox,
  IconCart,
  IconClock,
  IconMoney,
  IconTrend,
  IconUsers,
} from "@/components/admin/AdminIcons";
import {
  DeferredOrdersBarChart as OrdersBarChart,
  DeferredProgressList as ProgressList,
  DeferredRevenueAreaChart as RevenueAreaChart,
  DeferredStatusDonut as StatusDonut,
} from "@/components/admin/DeferredDashboardCharts";
import { getPrisma } from "@backend/lib/db";
import { formatDate, formatRwf } from "@backend/lib/format";
import { tryGetBusinessWallet } from "@backend/lib/xentripay";

function lastNDays(n: number) {
  const days: { key: string; label: string; start: Date; end: Date }[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);
    days.push({
      key: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      start: date,
      end,
    });
  }
  return days;
}

export default async function AdminOverviewPage() {
  const prisma = getPrisma();
  const days = lastNDays(7);
  const weekStart = days[0]?.start ?? new Date();

  const [
    productCount,
    orderCount,
    pendingOrders,
    recentOrders,
    revenue,
    paidRevenue,
    weekOrders,
    statusGroups,
    categoryGroups,
  ] = await Promise.all([
    prisma.product.count({ where: { active: true } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { not: "cancelled" } },
    }),
    prisma.order.aggregate({
      _sum: { total: true },
      _count: { _all: true },
      where: { paymentStatus: "paid" },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: weekStart }, status: { not: "cancelled" } },
      select: { createdAt: true, total: true, status: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.product.groupBy({
      by: ["categoryId"],
      where: { active: true },
      _count: { _all: true },
    }),
  ]);

  const walletResult = await tryGetBusinessWallet();
  const walletBalance = walletResult.ok ? Number(walletResult.wallet.balance) : null;

  const categories = await prisma.category.findMany({
    select: { id: true, name: true },
  });
  const categoryName = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const categoryTotal = categoryGroups.reduce((sum, row) => sum + row._count._all, 0) || 1;
  const catalogMix = categoryGroups
    .map((row) => ({
      label: categoryName[row.categoryId] ?? "Other",
      value: Math.round((row._count._all / categoryTotal) * 100),
      color: "#2f6fed",
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
    .map((item, index) => ({
      ...item,
      color: ["#2f6fed", "#22c55e", "#f59e0b", "#a855f7", "#38bdf8"][index] ?? "#2f6fed",
    }));

  const dailyCounts = days.map((day) =>
    weekOrders.filter((order) => order.createdAt >= day.start && order.createdAt < day.end).length,
  );
  const dailyRevenue = days.map((day) =>
    weekOrders
      .filter((order) => order.createdAt >= day.start && order.createdAt < day.end)
      .reduce((sum, order) => sum + order.total, 0),
  );

  const statusMap = Object.fromEntries(
    statusGroups.map((row) => [row.status, row._count._all]),
  );
  const donutSegments = [
    { label: "Pending", value: statusMap.pending ?? 0, color: "#f59e0b" },
    { label: "Confirmed", value: statusMap.confirmed ?? 0, color: "#2f6fed" },
    { label: "Preparing", value: statusMap.preparing ?? 0, color: "#a855f7" },
    { label: "Ready", value: statusMap.ready ?? 0, color: "#38bdf8" },
    { label: "Delivered", value: statusMap.delivered ?? 0, color: "#22c55e" },
    { label: "Cancelled", value: statusMap.cancelled ?? 0, color: "#ef4444" },
  ].filter((item) => item.value > 0);

  const weekRevenue = weekOrders.reduce((sum, order) => sum + order.total, 0);
  const avgOrder = orderCount > 0 ? Math.round((revenue._sum.total ?? 0) / orderCount) : 0;
  const earnedPaid = paidRevenue._sum.total ?? 0;

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        subtitle="Smart Link store performance at a glance"
        actions={
          <>
            <AdminButton href="/admin/finance" variant="ghost">
              Finance
            </AdminButton>
            <AdminButton href="/admin/products/new">Add product</AdminButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <AdminStat
          label="Wallet balance"
          value={typeof walletBalance === "number" ? formatRwf(walletBalance) : "—"}
          hint="XentriPay available"
          accent="#22c55e"
          icon={<IconMoney className="h-5 w-5" />}
          spark={[8, 10, 9, 12, 11, 14, 13]}
        />
        <AdminStat
          label="Earned (paid)"
          value={formatRwf(earnedPaid)}
          hint={`${paidRevenue._count._all} paid orders`}
          accent="#2f6fed"
          icon={<IconTrend className="h-5 w-5" />}
          spark={dailyRevenue.map((n) => Math.max(n / 1000, 2))}
        />
        <AdminStat
          label="Total orders"
          value={orderCount}
          hint={`${pendingOrders} awaiting action`}
          accent="#38bdf8"
          icon={<IconCart className="h-5 w-5" />}
          spark={dailyCounts.map((n) => n + 1)}
        />
        <AdminStat
          label="Pending"
          value={pendingOrders}
          hint="Need confirmation"
          accent="#f59e0b"
          icon={<IconClock className="h-5 w-5" />}
          spark={[3, 4, 2, 5, 4, 6, pendingOrders || 3]}
        />
        <AdminStat
          label="Products"
          value={productCount}
          hint="Live in catalog"
          accent="#a855f7"
          icon={<IconBox className="h-5 w-5" />}
          spark={[6, 8, 7, 10, 9, 12, productCount || 8]}
        />
        <AdminStat
          label="This week"
          value={formatRwf(weekRevenue)}
          hint={`${weekOrders.length} orders · avg ${formatRwf(avgOrder)}`}
          accent="#fb7185"
          icon={<IconUsers className="h-5 w-5" />}
          spark={dailyRevenue.map((n) => Math.max(n / 1000, 1))}
        />
      </div>

      <AdminCard className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-base font-bold text-white">Money & transactions</p>
          <p className="text-sm text-white/45">
            Track wallet balance, paid earnings, collections, and payouts in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminButton href="/admin/finance">Open finance</AdminButton>
          <AdminButton href="/admin/payouts" variant="ghost">
            Withdraw
          </AdminButton>
        </div>
      </AdminCard>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Revenue growth</h2>
              <p className="text-sm text-white/45">Last 7 days · RWF</p>
            </div>
            <p className="rounded-full bg-[#2f6fed]/15 px-3 py-1 text-xs font-semibold text-[#8eb6ff]">
              {formatRwf(weekRevenue)}
            </p>
          </div>
          <RevenueAreaChart values={dailyRevenue.map((n) => Math.max(n, 0))} labels={days.map((d) => d.label)} />
        </AdminCard>

        <AdminCard>
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-white">Order status</h2>
            <p className="text-sm text-white/45">Distribution across all orders</p>
          </div>
          {donutSegments.length === 0 ? (
            <p className="py-10 text-center text-sm text-white/45">No orders yet.</p>
          ) : (
            <StatusDonut
              segments={donutSegments}
              centerLabel="Orders"
              centerValue={orderCount}
            />
          )}
        </AdminCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <AdminCard>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Orders this week</h2>
              <p className="text-sm text-white/45">Daily order volume</p>
            </div>
            <div className="flex gap-4 text-sm">
              <div>
                <p className="text-white/40">Orders</p>
                <p className="font-semibold text-white">{weekOrders.length}</p>
              </div>
              <div>
                <p className="text-white/40">Revenue</p>
                <p className="font-semibold text-white">{formatRwf(weekRevenue)}</p>
              </div>
            </div>
          </div>
          <OrdersBarChart values={dailyCounts} labels={days.map((d) => d.label)} />
        </AdminCard>

        <AdminCard>
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-white">Catalog mix</h2>
            <p className="text-sm text-white/45">Share of active products by category</p>
          </div>
          {catalogMix.length === 0 ? (
            <p className="py-8 text-sm text-white/45">Add products to see category mix.</p>
          ) : (
            <ProgressList items={catalogMix} />
          )}
        </AdminCard>
      </div>

      <AdminCard className="mt-6 overflow-hidden p-0">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Recent orders</h2>
            <p className="text-sm text-white/45">Latest checkout activity</p>
          </div>
          <Link href="/admin/orders" className="text-sm font-semibold text-[#8eb6ff] hover:underline">
            View all
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="px-5 py-8 text-sm text-white/45">
            No orders yet. They appear here after checkout.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-white/8 text-xs uppercase tracking-wide text-white/40">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-white hover:text-[#8eb6ff]"
                      >
                        {order.id}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-white/90">{order.contactName}</div>
                      <div className="text-xs text-white/40">{order.contactPhone}</div>
                    </td>
                    <td className="px-5 py-3.5 text-white/85">{formatRwf(order.total)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3.5 text-white/45">{formatDate(order.createdAt)}</td>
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
