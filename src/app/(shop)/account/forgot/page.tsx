import Link from "next/link";
import { ForgotPasswordForm } from "@/components/account/AuthForms";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
        Account recovery
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep sm:text-4xl">
        Forgot password
      </h1>
      <p className="mt-3 text-sm text-muted sm:text-base">
        Enter the email on your SmartLink account. We will send a secure reset link if it exists.
      </p>

      <div className="mt-8 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <ForgotPasswordForm />
      </div>

      <p className="mt-5 text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/account/login" className="font-semibold text-brand underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
