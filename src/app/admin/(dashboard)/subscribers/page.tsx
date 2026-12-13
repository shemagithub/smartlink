import { deleteSubscriberAction } from "@backend/actions/admin";
import { AdminCard, AdminPageHeader } from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";
import { formatDate } from "@backend/lib/format";

export default async function AdminSubscribersPage() {
  const subscribers = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <AdminPageHeader
        title="Subscribers"
        subtitle={`${subscribers.length} email${subscribers.length === 1 ? "" : "s"} from the footer newsletter. New signups get a confirmation email.`}
      />

      <AdminCard className="overflow-hidden p-0">
        {subscribers.length === 0 ? (
          <p className="p-5 text-sm text-white/45">No subscribers yet.</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((subscriber) => (
                <tr key={subscriber.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-medium text-white">{subscriber.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        subscriber.active
                          ? "rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300"
                          : "rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/45"
                      }
                    >
                      {subscriber.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white/40">{formatDate(subscriber.createdAt)}</td>
                  <td className="px-4 py-3">
                    <form action={deleteSubscriberAction}>
                      <input type="hidden" name="id" value={subscriber.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                      >
                        Remove
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </AdminCard>
    </div>
  );
}
