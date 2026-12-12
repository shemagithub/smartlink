import Link from "next/link";
import { VerifyEmailForm } from "@/components/account/AuthForms";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const params = await searchParams;
  const email = params.email || "";
  const next = params.next?.startsWith("/") ? params.next : "/account";

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
        Email verification
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep sm:text-4xl">
        Enter your code
      </h1>
      <p className="mt-3 text-sm text-muted sm:text-base">
        We sent a 6-digit code to your email. Enter it below to activate your account and start
        shopping with saved addresses.
      </p>

      <div className="mt-8 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <VerifyEmailForm email={email} next={next} />
      </div>

      <p className="mt-5 text-center text-sm text-muted">
        Wrong account?{" "}
        <Link href="/account/login" className="font-semibold text-brand underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
