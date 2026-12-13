import Image from "next/image";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getStoreCompany } from "@backend/lib/settings";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reason?: string }>;
}) {
  const [params, company] = await Promise.all([searchParams, getStoreCompany()]);
  const logo = company.logoUrl || "/smartlink-logo.png";
  const sessionExpired = params.reason === "expired";

  return (
    <div className="admin-app relative flex min-h-screen items-center justify-center overflow-hidden bg-[#08111f] px-4">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#2f6fed]/20 blur-3xl" />
        <div className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-[#22c55e]/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0f1b2e] p-8 text-white shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
        <Image
          src={logo}
          alt={company.name}
          width={160}
          height={120}
          className="h-12 w-auto object-contain brightness-0 invert"
          unoptimized={logo.startsWith("/uploads/") || logo.startsWith("http")}
        />
        <h1 className="mt-6 font-display text-2xl font-bold">Admin Control Panel</h1>
        <p className="mt-2 text-sm text-white/55">
          Sign in to manage products, orders, logo, and store settings.
        </p>

        {sessionExpired ? (
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
            Your session expired for security. Please sign in again.
          </p>
        ) : null}

        {params.error ? (
          <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            Invalid email or password.
          </p>
        ) : null}

        <AdminLoginForm />
      </div>
    </div>
  );
}
