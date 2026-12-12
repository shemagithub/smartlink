"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  forgotPasswordAction,
  loginCustomerAction,
  registerCustomerAction,
  resendVerificationAction,
  resetPasswordAction,
  verifyEmailAction,
} from "@backend/actions/customer";
import { PasswordField, TextField } from "@/components/account/FormControls";

type AuthState = { error?: string; ok?: boolean; message?: string } | null;

function MailGlyph() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function UserGlyph() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M5.5 18.5c1.3-2.8 3.5-4.2 6.5-4.2s5.2 1.4 6.5 4.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PhoneGlyph() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="7.5" y="3.5" width="9" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M10.5 17.5h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function LoginForm({ next = "/account" }: { next?: string }) {
  const [state, action, pending] = useActionState(
    loginCustomerAction as (
      prev: AuthState,
      formData: FormData,
    ) => Promise<AuthState>,
    null,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <TextField
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@email.com"
        leading={<MailGlyph />}
      />

      <PasswordField
        label="Password"
        name="password"
        required
        minLength={6}
        autoComplete="current-password"
        placeholder="Enter your password"
      />

      <div className="flex justify-end">
        <Link
          href="/account/forgot"
          className="text-xs font-semibold text-brand underline-offset-2 hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-1 w-full rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_55%,#143a5c_100%)] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(6,25,45,0.28)] transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link
          href={`/account/register?next=${encodeURIComponent(next)}`}
          className="font-semibold text-brand underline-offset-2 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next = "/account" }: { next?: string }) {
  const [state, action, pending] = useActionState(
    registerCustomerAction as (
      prev: AuthState,
      formData: FormData,
    ) => Promise<AuthState>,
    null,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <TextField
        label="Full name"
        name="name"
        type="text"
        required
        minLength={2}
        autoComplete="name"
        placeholder="Your full name"
        leading={<UserGlyph />}
      />

      <TextField
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@email.com"
        leading={<MailGlyph />}
      />

      <TextField
        label="Phone"
        name="phone"
        type="tel"
        autoComplete="tel"
        placeholder="07..."
        leading={<PhoneGlyph />}
      />

      <PasswordField
        label="Password"
        name="password"
        required
        minLength={6}
        autoComplete="new-password"
        placeholder="At least 6 characters"
        hint="Use 6+ characters. You can show or hide it anytime."
      />

      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        required
        minLength={6}
        autoComplete="new-password"
        placeholder="Repeat password"
      />

      <button
        type="submit"
        disabled={pending}
        className="mt-1 w-full rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_55%,#143a5c_100%)] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(6,25,45,0.28)] transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>

      <p className="text-center text-xs text-muted">
        We will email a verification code after you register.
      </p>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={`/account/login?next=${encodeURIComponent(next)}`}
          className="font-semibold text-brand underline-offset-2 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function VerifyEmailForm({
  email = "",
  next = "/account",
}: {
  email?: string;
  next?: string;
}) {
  const [verifyState, verifyAction, verifyPending] = useActionState(
    verifyEmailAction as (
      prev: AuthState,
      formData: FormData,
    ) => Promise<AuthState>,
    null,
  );
  const [resendState, resendAction, resendPending] = useActionState(
    resendVerificationAction as (
      prev: AuthState,
      formData: FormData,
    ) => Promise<AuthState>,
    null,
  );

  return (
    <div className="space-y-5">
      <form action={verifyAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {verifyState?.error ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {verifyState.error}
          </p>
        ) : null}
        <TextField
          label="Email"
          name="email"
          type="email"
          required
          defaultValue={email}
          autoComplete="email"
          placeholder="you@email.com"
          leading={<MailGlyph />}
        />
        <TextField
          label="Verification code"
          name="code"
          type="text"
          inputMode="numeric"
          required
          minLength={6}
          maxLength={6}
          pattern="[0-9]{6}"
          autoComplete="one-time-code"
          placeholder="6-digit code"
        />
        <button
          type="submit"
          disabled={verifyPending}
          className="w-full rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_55%,#143a5c_100%)] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(6,25,45,0.28)] transition hover:brightness-110 disabled:opacity-60"
        >
          {verifyPending ? "Verifying..." : "Verify email"}
        </button>
      </form>

      <form action={resendAction} className="space-y-3 border-t border-border pt-4">
        <input type="hidden" name="email" value={email} />
        {resendState?.error ? (
          <p className="text-sm text-red-700">{resendState.error}</p>
        ) : null}
        {resendState?.ok ? (
          <p className="text-sm text-emerald-700">{resendState.message}</p>
        ) : null}
        <button
          type="submit"
          disabled={resendPending || !email}
          className="w-full rounded-full border border-border bg-background px-4 py-2.5 text-sm font-semibold text-brand disabled:opacity-50"
        >
          {resendPending ? "Sending..." : "Resend code"}
        </button>
      </form>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    forgotPasswordAction as (
      prev: AuthState,
      formData: FormData,
    ) => Promise<AuthState>,
    null,
  );

  return (
    <form action={action} className="space-y-4">
      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          {state.message}
        </p>
      ) : null}
      <TextField
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@email.com"
        leading={<MailGlyph />}
      />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_55%,#143a5c_100%)] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(6,25,45,0.28)] transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Sending..." : "Send reset link"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(
    resetPasswordAction as (
      prev: AuthState,
      formData: FormData,
    ) => Promise<AuthState>,
    null,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      <PasswordField
        label="New password"
        name="password"
        required
        minLength={6}
        autoComplete="new-password"
        placeholder="At least 6 characters"
      />
      <PasswordField
        label="Confirm new password"
        name="confirmPassword"
        required
        minLength={6}
        autoComplete="new-password"
        placeholder="Repeat password"
      />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_55%,#143a5c_100%)] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(6,25,45,0.28)] transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Update password"}
      </button>
    </form>
  );
}
