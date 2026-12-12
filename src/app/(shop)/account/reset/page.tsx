import Link from "next/link";
import { ResetPasswordForm } from "@/components/account/AuthForms";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
        Account recovery
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep sm:text-4xl">
        Set a new password
      </h1>
      <p className="mt-3 text-sm text-muted sm:text-base">
        Choose a new password for your account. The reset link works for 30 minutes.
      </p>

      <div className="mt-8 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="space-y-4 text-sm text-muted">
            <p>This reset link is missing or incomplete.</p>
            <Link
              href="/account/forgot"
              className="inline-flex rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white"
            >
              Request a new link
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
