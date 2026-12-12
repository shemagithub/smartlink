"use client";

import { useActionState } from "react";
import {
  deleteCustomerAddressAction,
  saveCustomerAddressAction,
} from "@backend/actions/customer";
import { TextField } from "@/components/account/FormControls";

export type AddressRecord = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export function AddressForm({
  address,
  defaults,
}: {
  address?: AddressRecord | null;
  defaults?: { fullName?: string; phone?: string };
}) {
  const [state, action, pending] = useActionState(saveCustomerAddressAction, null);

  return (
    <form action={action} className="space-y-4">
      {address?.id ? <input type="hidden" name="id" value={address.id} /> : null}
      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Label"
          name="label"
          defaultValue={address?.label || "Home"}
          placeholder="Home, Work..."
        />
        <TextField
          label="Full name"
          name="fullName"
          required
          defaultValue={address?.fullName || defaults?.fullName || ""}
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          required
          defaultValue={address?.phone || defaults?.phone || ""}
        />
        <TextField
          label="District / state"
          name="state"
          required
          defaultValue={address?.state || "Nyarugenge"}
        />
      </div>

      <TextField
        label="Street address"
        name="line1"
        required
        defaultValue={address?.line1 || ""}
        placeholder="Street, house number"
      />

      <TextField
        label="Apartment / landmark"
        name="line2"
        defaultValue={address?.line2 || ""}
        placeholder="Optional"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TextField label="City" name="city" defaultValue={address?.city || "Kigali"} />
        <TextField
          label="Postal code"
          name="postalCode"
          defaultValue={address?.postalCode || "00000"}
        />
        <div className="sm:col-span-2 lg:col-span-1">
          <TextField
            label="Country"
            name="country"
            defaultValue={address?.country || "Rwanda"}
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 rounded-2xl border border-[#c8d5e3] bg-[#f7fafc] px-3.5 py-3 text-sm font-medium text-brand-deep">
        <input
          type="checkbox"
          name="isDefault"
          defaultChecked={address?.isDefault ?? true}
          className="h-4 w-4 rounded border-[#c8d5e3] text-brand focus:ring-brand/30"
        />
        Use as default delivery address
      </label>

      <button
        type="submit"
        disabled={pending}
        className="rounded-2xl bg-[linear-gradient(135deg,#06192d_0%,#0a2f52_100%)] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(6,25,45,0.22)] transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Saving..." : address ? "Update address" : "Save address"}
      </button>
    </form>
  );
}

export function DeleteAddressButton({ id }: { id: string }) {
  return (
    <form action={deleteCustomerAddressAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
      >
        Delete
      </button>
    </form>
  );
}
