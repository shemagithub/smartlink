"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { updateCustomerProfileAction } from "@backend/actions/customer";
import { TextField } from "@/components/account/FormControls";
import type { AccountCustomer } from "@/components/CustomerProvider";

export function ProfileForm({ customer }: { customer: AccountCustomer }) {
  const [state, action, pending] = useActionState(updateCustomerProfileAction, null);
  const [preview, setPreview] = useState(customer.avatarUrl || "");

  return (
    <form action={action} encType="multipart/form-data" className="space-y-5">
      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-col gap-4 min-[420px]:flex-row min-[420px]:items-center">
        <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-white bg-brand-soft shadow-[0_8px_20px_rgba(6,25,45,0.12)] ring-1 ring-[#c8d5e3]">
          {preview ? (
            <Image
              src={preview}
              alt={customer.name}
              fill
              className="object-cover"
              unoptimized={preview.startsWith("/uploads/") || preview.startsWith("blob:")}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-brand">
              {customer.name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <label className="block min-w-0 flex-1 text-[13px] font-semibold tracking-wide text-brand-deep">
          Profile picture
          <input
            className="mt-2 block w-full cursor-pointer rounded-2xl border border-dashed border-[#c8d5e3] bg-[#f7fafc] px-3 py-3 text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-brand file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:border-brand/40"
            name="avatar"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) setPreview(URL.createObjectURL(file));
            }}
          />
        </label>
      </div>

      <TextField
        label="Full name"
        name="name"
        type="text"
        required
        minLength={2}
        defaultValue={customer.name}
      />

      <TextField
        label="Email"
        type="email"
        value={customer.email}
        disabled
        readOnly
        hint="Email is used for sign-in and cannot be changed here."
      />

      <TextField
        label="Phone"
        name="phone"
        type="tel"
        defaultValue={customer.phone || ""}
        placeholder="07..."
      />

      <button
        type="submit"
        disabled={pending}
        className="rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_100%)] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(6,25,45,0.22)] transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}
