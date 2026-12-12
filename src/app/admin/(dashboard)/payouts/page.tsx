import { AdminCard, AdminPageHeader, StatusBadge } from "@/components/admin/AdminShell";
import { PayoutWorkspace } from "@/components/admin/PayoutWorkspace";
import { getPrisma } from "@backend/lib/db";
import { formatDate, formatRwf } from "@backend/lib/format";
import {
  getPayoutOtpEmail,
  isXentriPayConfigured,
  tryGetBusinessWallet,
} from "@backend/lib/xentripay";

export default async function AdminPayoutsPage() {
  const prisma = getPrisma();

  let history: Awaited<ReturnType<typeof prisma.payout.findMany>> = [];
  let historyError: string | null = null;
  try {
    history = await prisma.payout.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
    });
  } catch (error) {
    console.error("[admin/payouts] history", error);
    historyError =
      "Payout history is unavailable. Run `npx prisma db push --schema backend/prisma/schema.prisma` on the server, then restart web.";
  }

  let walletBalance: number | null = null;
  let walletCurrency = "RWF";
  let walletName: string | null = null;
  let walletError: string | null = null;

  if (!isXentriPayConfigured()) {
    walletError = "Set XENTRIPAY_API_KEY to enable wallet balance and payouts.";
  } else {
    try {
      const walletResult = await tryGetBusinessWallet();
      if (walletResult.ok) {
        walletBalance = Number(walletResult.wallet.balance);
        walletCurrency = walletResult.wallet.currency || "RWF";
        walletName = walletResult.wallet.businessName || null;
      } else {
        walletError = walletResult.error;
      }
    } catch (error) {
      console.error("[admin/payouts] wallet", error);
      walletError =
        error instanceof Error ? error.message : "Could not load wallet balance.";
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Withdraw / Payouts"
        subtitle="Send money from your XentriPay wallet to MoMo after validating the registered name."
      />

      <PayoutWorkspace
        walletBalance={walletBalance}
        walletCurrency={walletCurrency}
        walletName={walletName}
        walletError={walletError}
        otpEmailConfigured={Boolean(getPayoutOtpEmail())}
      />

      <div className="mt-6">
        <AdminPageHeader title="Recent payouts" subtitle="Local record of initiated and confirmed transfers." />
        {historyError ? (
          <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            {historyError}
          </p>
        ) : null}
        <AdminCard className="overflow-hidden p-0">
          {history.length === 0 ? (
            <p className="p-5 text-sm text-white/45">
              {historyError ? "History could not be loaded." : "No payouts yet."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
                  <tr>
                    <th className="px-4 py-3 font-semibold">When</th>
                    <th className="px-4 py-3 font-semibold">Recipient</th>
                    <th className="px-4 py-3 font-semibold">Provider</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-white/45">{formatDate(item.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-white/90">
                          {item.registeredName || "—"}
                        </div>
                        <div className="text-xs text-white/40">{item.phoneDisplay}</div>
                      </td>
                      <td className="px-4 py-3 text-white/70">{item.providerLabel || item.providerId}</td>
                      <td className="px-4 py-3 text-white/85">
                        {formatRwf(item.amount)}
                        {item.txnCharge != null ? (
                          <div className="text-xs text-white/35">Fee {formatRwf(item.txnCharge)}</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                        {item.statusMessage ? (
                          <div className="mt-1 max-w-[220px] truncate text-xs text-white/35">
                            {item.statusMessage}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-white/45">
                        <div>{item.customerReference}</div>
                        {item.internalRef ? <div>{item.internalRef}</div> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
