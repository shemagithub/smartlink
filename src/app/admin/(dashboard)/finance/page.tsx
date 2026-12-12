import Link from "next/link";
import {
  AdminButton,
  AdminCard,
  AdminPageHeader,
  AdminStat,
  StatusBadge,
} from "@/components/admin/AdminShell";
import { IconCart, IconClock, IconMoney, IconTrend } from "@/components/admin/AdminIcons";
import { getPrisma } from "@backend/lib/db";
import { formatDate, formatRwf } from "@backend/lib/format";
import {
  isXentriPayConfigured,
  listCollections,
  tryGetBusinessWallet,
  type CollectionRow,
} from "@backend/lib/xentripay";

type FeedItem = {
  id: string;
  kind: "in" | "out" | "pending";
  title: string;
  subtitle: string;
  amount: number;
  fee?: number | null;
  net?: number | null;
  status: string;
  when: Date;
  href?: string;
};

function isSuccessfulStatus(status: string | null | undefined) {
  const value = String(status || "").toUpperCase();
  return ["SUCCESS", "SUCCESSFUL", "PAID", "COMPLETED"].includes(value);
}

function collectionLabel(row: CollectionRow) {
  const method = String(row.pmethod || "").toLowerCase();
  if (method === "momo") return "Mobile Money";
  if (method === "cc") return "Card";
  return method || row.collectionType || "Collection";
}

export default async function AdminFinancePage() {
  const prisma = getPrisma();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [paidAgg, paidMonthAgg, awaitingAgg, recentPaidOrders] =
    await Promise.all([
      prisma.order.aggregate({
        where: { paymentStatus: "paid" },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.order.aggregate({
        where: { paymentStatus: "paid", paidAt: { gte: monthStart } },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.order.aggregate({
        where: { paymentStatus: "awaiting_payment" },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.order.findMany({
        where: { paymentStatus: "paid" },
        orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        take: 25,
        select: {
          id: true,
          contactName: true,
          contactPhone: true,
          total: true,
          paymentMethod: true,
          paymentStatus: true,
          paidAt: true,
          createdAt: true,
        },
      }),
    ]);

  let payouts: Awaited<ReturnType<typeof prisma.payout.findMany>> = [];
  try {
    payouts = await prisma.payout.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
    });
  } catch (error) {
    console.error("[admin/finance] payouts", error);
  }

  const paidCount = paidAgg._count._all;
  const awaitingCount = awaitingAgg._count._all;
  const successfulPayouts = payouts.filter((item) => isSuccessfulStatus(item.status));
  const pendingPayouts = payouts.filter((item) => {
    const status = item.status.toLowerCase();
    return status.includes("pending") || status === "draft";
  });
  const payoutsSent = successfulPayouts.reduce((sum, item) => sum + item.amount, 0);
  const payoutFees = successfulPayouts.reduce((sum, item) => sum + (item.txnCharge || 0), 0);
  const payoutPendingAmount = pendingPayouts.reduce((sum, item) => sum + item.amount, 0);

  let walletBalance: number | null = null;
  let walletCurrency = "RWF";
  let walletName: string | null = null;
  let walletError: string | null = null;
  let collections: CollectionRow[] = [];
  let collectionsError: string | null = null;
  let collectionsTotal = 0;

  if (!isXentriPayConfigured()) {
    walletError = "Set XENTRIPAY_API_KEY to load live wallet balance and gateway collections.";
  } else {
    const [walletResult, collectionsResult] = await Promise.all([
      tryGetBusinessWallet(),
      listCollections({ page: 0, size: 40 })
        .then((page) => ({ ok: true as const, page }))
        .catch((error: unknown) => ({
          ok: false as const,
          error:
            error instanceof Error
              ? error.message
              : "Could not load XentriPay collections.",
        })),
    ]);

    if (walletResult.ok) {
      walletBalance = Number(walletResult.wallet.balance);
      walletCurrency = walletResult.wallet.currency || "RWF";
      walletName = walletResult.wallet.businessName || null;
    } else {
      walletError = walletResult.error;
    }

    if (collectionsResult.ok) {
      collections = collectionsResult.page.content;
      collectionsTotal =
        collectionsResult.page.totalElements ?? collections.length;
    } else {
      collectionsError = collectionsResult.error;
    }
  }

  const earnedTotal = paidAgg._sum.total ?? 0;
  const earnedMonth = paidMonthAgg._sum.total ?? 0;
  const awaitingTotal = awaitingAgg._sum.total ?? 0;

  const feed: FeedItem[] = [];

  for (const row of collections) {
    const amount = Math.round(Number(row.amount) || 0);
    const fee = row.txnCharge != null ? Math.round(Number(row.txnCharge)) : null;
    const net =
      row.walletCreditAmount != null
        ? Math.round(Number(row.walletCreditAmount))
        : fee != null
          ? amount - fee
          : amount;
    const when = row.createdAt ? new Date(row.createdAt) : new Date();
    const ok = isSuccessfulStatus(row.status);
    feed.push({
      id: `xp-${row.refid || row.id || row.customerRef || when.getTime()}`,
      kind: ok ? "in" : "pending",
      title: `Collection · ${collectionLabel(row)}`,
      subtitle: `${row.customerRef || "—"} · ${row.refid || "no ref"}`,
      amount,
      fee,
      net,
      status: String(row.status || "unknown").toLowerCase(),
      when,
      href: row.customerRef?.startsWith("ord") || row.customerRef?.includes("-")
        ? `/admin/orders/${row.customerRef}`
        : undefined,
    });
  }

  for (const order of recentPaidOrders) {
    // Prefer gateway collections when present; still show store paid orders for clarity.
    feed.push({
      id: `order-${order.id}`,
      kind: "in",
      title: `Order paid · ${order.contactName}`,
      subtitle: `${order.id} · ${order.paymentMethod || "online"} · ${order.contactPhone}`,
      amount: order.total,
      status: order.paymentStatus,
      when: order.paidAt || order.createdAt,
      href: `/admin/orders/${order.id}`,
    });
  }

  for (const payout of payouts) {
    const ok = isSuccessfulStatus(payout.status);
    feed.push({
      id: `payout-${payout.id}`,
      kind: ok ? "out" : "pending",
      title: `Payout · ${payout.registeredName || payout.phoneDisplay}`,
      subtitle: `${payout.phoneDisplay} · ${payout.providerLabel || payout.providerId}`,
      amount: payout.amount,
      fee: payout.txnCharge,
      status: payout.status,
      when: payout.createdAt,
      href: "/admin/payouts",
    });
  }

  feed.sort((a, b) => b.when.getTime() - a.when.getTime());
  const uniqueFeed = feed
    .filter((item, index, arr) => {
      // Drop duplicate order rows when a matching collection already exists.
      if (!item.id.startsWith("order-")) return true;
      const orderId = item.id.replace(/^order-/, "");
      return !arr.some(
        (other) =>
          other.id.startsWith("xp-") &&
          other.subtitle.toLowerCase().includes(orderId.toLowerCase()),
      );
    })
    .slice(0, 50);

  return (
    <div>
      <AdminPageHeader
        title="Finance"
        subtitle="Wallet balance, money earned from checkout, and recent payment activity."
        actions={
          <>
            <AdminButton href="/admin/payouts" variant="ghost">
              Withdraw
            </AdminButton>
            <AdminButton href="/admin/orders">Orders</AdminButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Wallet balance"
          value={typeof walletBalance === "number" ? formatRwf(walletBalance) : "—"}
          hint={walletName ? `${walletName} · ${walletCurrency}` : walletCurrency}
          accent="#22c55e"
          icon={<IconMoney className="h-5 w-5" />}
        />
        <AdminStat
          label="Earned (paid)"
          value={formatRwf(earnedTotal)}
          hint={`${paidCount} paid orders`}
          accent="#2f6fed"
          icon={<IconTrend className="h-5 w-5" />}
        />
        <AdminStat
          label="This month"
          value={formatRwf(earnedMonth)}
          hint={`${paidMonthAgg._count._all} paid this month`}
          accent="#38bdf8"
          icon={<IconCart className="h-5 w-5" />}
        />
        <AdminStat
          label="Awaiting payment"
          value={formatRwf(awaitingTotal)}
          hint={`${awaitingCount} open checkouts`}
          accent="#f59e0b"
          icon={<IconClock className="h-5 w-5" />}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AdminCard>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
            Payouts sent
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {formatRwf(payoutsSent)}
          </p>
          <p className="mt-1 text-sm text-white/45">
            {successfulPayouts.length} successful
            {payoutFees > 0 ? ` · fees ${formatRwf(payoutFees)}` : ""}
          </p>
        </AdminCard>
        <AdminCard>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
            Payouts pending
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {formatRwf(payoutPendingAmount)}
          </p>
          <p className="mt-1 text-sm text-white/45">
            {pendingPayouts.length} waiting OTP / processing
          </p>
        </AdminCard>
        <AdminCard>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
            Gateway collections
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {collectionsTotal || collections.length}
          </p>
          <p className="mt-1 text-sm text-white/45">
            XentriPay collection records loaded
          </p>
        </AdminCard>
      </div>

      {walletError || collectionsError ? (
        <AdminCard className="mt-4 border-amber-400/20 bg-amber-500/5">
          <p className="text-sm text-amber-100">
            {[walletError, collectionsError].filter(Boolean).join(" · ")}
          </p>
        </AdminCard>
      ) : null}

      <AdminCard className="mt-6 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Transactions</h2>
            <p className="text-sm text-white/45">
              Collections in, payouts out, and store paid orders
            </p>
          </div>
          <Link href="/admin/payouts" className="text-sm font-semibold text-[#8eb6ff] hover:underline">
            Make a payout
          </Link>
        </div>

        {uniqueFeed.length === 0 ? (
          <p className="px-5 py-10 text-sm text-white/45">
            No transactions yet. Paid checkouts and payouts will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
                <tr>
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {uniqueFeed.map((item) => (
                  <tr key={item.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-white/45">{formatDate(item.when)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          item.kind === "in"
                            ? "rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300"
                            : item.kind === "out"
                              ? "rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300"
                              : "rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300"
                        }
                      >
                        {item.kind === "in" ? "In" : item.kind === "out" ? "Out" : "Pending"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {item.href ? (
                        <Link href={item.href} className="font-medium text-white hover:text-[#8eb6ff]">
                          {item.title}
                        </Link>
                      ) : (
                        <div className="font-medium text-white/90">{item.title}</div>
                      )}
                      <div className="text-xs text-white/40">{item.subtitle}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className={
                          item.kind === "out"
                            ? "font-semibold text-rose-300"
                            : "font-semibold text-emerald-300"
                        }
                      >
                        {item.kind === "out" ? "−" : "+"}
                        {formatRwf(item.amount)}
                      </div>
                      {item.fee != null ? (
                        <div className="text-xs text-white/35">Fee {formatRwf(item.fee)}</div>
                      ) : null}
                      {item.net != null && item.kind === "in" ? (
                        <div className="text-xs text-white/35">Net {formatRwf(item.net)}</div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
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
