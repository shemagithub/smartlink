"use client";

import { loginAction } from "@backend/actions/admin";
import { PasswordField } from "@/components/account/FormControls";

export function AdminLoginForm({ defaultEmail }: { defaultEmail?: string }) {
  return (
    <form action={loginAction} className="mt-8 space-y-4">
      <label className="block text-sm">
        <span className="mb-1.5 block text-white/70">Email</span>
        <input
          name="email"
          type="email"
          required
          defaultValue={defaultEmail || "admin@smartlink.rw"}
          autoComplete="username"
          className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
        />
      </label>

      <PasswordField
        label="Password"
        name="password"
        required
        autoComplete="current-password"
        placeholder="Enter admin password"
        tone="dark"
        className="rounded-xl"
      />

      <button
        type="submit"
        className="w-full rounded-xl bg-[#2f6fed] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb]"
      >
        Sign in
      </button>
    </form>
  );
}
