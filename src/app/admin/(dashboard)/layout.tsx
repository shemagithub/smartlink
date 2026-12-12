import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@backend/lib/auth";
import { prisma } from "@backend/lib/db";
import { getStoreCompany } from "@backend/lib/settings";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [pendingOrders, company] = await Promise.all([
    prisma.order.count({ where: { status: "pending" } }),
    getStoreCompany(),
  ]);

  return (
    <AdminShell
      adminName={session.name}
      pendingOrders={pendingOrders}
      logoUrl={company.logoUrl}
    >
      {children}
    </AdminShell>
  );
}
