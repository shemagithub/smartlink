import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/AuthForms";
import { getCurrentCustomer } from "@backend/lib/customer-auth";

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const [params, customer] = await Promise.all([searchParams, getCurrentCustomer()]);
  const next = params.next?.startsWith("/") ? params.next : "/account";
  if (customer) redirect(next);
  const sessionExpired = params.reason === "expired";

  return (
    <div className="relative mx-auto max-w-md">
      <div className="pointer-events-none absolute -left-10 -top-8 h-40 w-40 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-8 top-24 h-36 w-36 rounded-full bg-[#c62828]/10 blur-3xl" />

      <div className="relative">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Welcome back</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep sm:text-4xl">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Use your SmartLink account for faster checkout, saved addresses, and order history.
        </p>

        {sessionExpired ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Your session expired for security. Please sign in again.
          </p>
        ) : null}

        <div className="mt-6 overflow-hidden rounded-[1.4rem] border border-[#c8d5e3] bg-surface shadow-[0_18px_40px_rgba(6,25,45,0.08)]">
          <div className="h-1.5 bg-[linear-gradient(90deg,#06192d_0%,#0a2f52_50%,#c62828_100%)]" />
          <div className="p-5 sm:p-6">
            <LoginForm next={next} />
          </div>
        </div>

        <p className="mt-4 text-center text-sm text-muted">
          <Link href="/shop" className="font-semibold text-brand underline-offset-2 hover:underline">
            Continue shopping
          </Link>
        </p>
      </div>
    </div>
  );
}
