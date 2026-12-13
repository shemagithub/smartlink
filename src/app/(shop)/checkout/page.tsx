"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { useCustomer } from "@/components/CustomerProvider";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";
import { LocationMap } from "@/components/checkout/LocationMap";
import {
  defaultSavedAddresses,
  formatAddress,
  getShippingFee,
  type DeliveryMethod,
  type DeliveryZoneOption,
  type PickupOffice,
  type SavedAddress,
} from "@/data/checkout";
import { company as fallbackCompany } from "@/data/company";
import { formatPrice } from "@/data/products";
import { mediaImageProps } from "@/lib/image";
import { cn } from "@/lib/utils";

type AddressMode = "saved" | "new" | "gps";

const emptyAddress: SavedAddress = {
  id: "",
  label: "New address",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "Kigali",
  state: "Nyarugenge",
  postalCode: "00000",
  country: "Rwanda",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, itemCount } = useCart();
  const {
    customer,
    addresses: accountAddresses,
    loading: accountLoading,
  } = useCustomer();
  const [ready, setReady] = useState(false);
  const [accountHydrated, setAccountHydrated] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [method, setMethod] = useState<DeliveryMethod>("delivery");
  const [pickupOffices, setPickupOffices] = useState<PickupOffice[]>([]);
  const [officeId, setOfficeId] = useState("");
  const [fallbackDeliveryFee, setFallbackDeliveryFee] = useState(14000);
  const [freeDeliveryMinimum, setFreeDeliveryMinimum] = useState(200000);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZoneOption[]>([]);
  const [company, setCompany] = useState(fallbackCompany);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [addressMode, setAddressMode] = useState<AddressMode>("new");
  const [draftAddress, setDraftAddress] = useState<SavedAddress>(emptyAddress);
  const [gpsStatus, setGpsStatus] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactNotes, setContactNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"momo" | "cc">("momo");
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [paymentHint, setPaymentHint] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const response = await fetch("/api/checkout-config");
        if (!response.ok) throw new Error("Failed to load checkout config");
        const data = await response.json();
        if (!active) return;
        setPickupOffices(data.offices || []);
        setOfficeId(data.offices?.[0]?.id ?? "");
        setFallbackDeliveryFee(data.deliveryFee ?? 14000);
        setFreeDeliveryMinimum(data.freeDeliveryMinimum ?? 200000);
        setDeliveryZones(Array.isArray(data.deliveryZones) ? data.deliveryZones : []);
        if (data.company) setCompany(data.company);
      } catch {
        if (!active) return;
      } finally {
        if (active) setReady(true);
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (accountLoading || accountHydrated) return;

    if (customer) {
      setContactName((current) => current || customer.name);
      setContactPhone((current) => current || customer.phone || "");
      setContactEmail((current) => current || customer.email);
      setDraftAddress((current) => ({
        ...current,
        fullName: current.fullName || customer.name,
        phone: current.phone || customer.phone || "",
      }));
    }

    if (accountAddresses.length > 0) {
      setAddresses(accountAddresses);
      setSelectedAddressId(accountAddresses[0].id);
      setAddressMode("saved");
      setContactName((current) => current || accountAddresses[0].fullName);
      setContactPhone((current) => current || accountAddresses[0].phone);
    } else if (!customer) {
      setAddresses(defaultSavedAddresses);
      setSelectedAddressId(defaultSavedAddresses[0]?.id ?? "");
      setAddressMode("saved");
    } else {
      setAddresses([]);
      setSelectedAddressId("");
      setAddressMode("new");
    }

    setAccountHydrated(true);
  }, [accountLoading, accountHydrated, customer, accountAddresses]);

  const selectedOffice = pickupOffices.find((office) => office.id === officeId);
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
  const activeDeliveryAddress =
    addressMode === "saved" ? selectedAddress : draftAddress;
  const selectedDistrict = (activeDeliveryAddress?.state || "").trim();
  const matchedZone = deliveryZones.find(
    (zone) => zone.district.toLowerCase() === selectedDistrict.toLowerCase(),
  );
  const districtFee = matchedZone?.fee ?? fallbackDeliveryFee;
  const shipping = getShippingFee(method, subtotal, {
    district: selectedDistrict,
    zones: deliveryZones,
    fallbackFee: fallbackDeliveryFee,
    freeDeliveryMinimum,
  });
  const total = subtotal + shipping;

  const canContinueDelivery = useMemo(() => {
    if (method === "pickup") return Boolean(officeId);
    if (addressMode === "saved") return Boolean(selectedAddress);
    return Boolean(
      draftAddress.fullName.trim() &&
        draftAddress.phone.trim() &&
        draftAddress.line1.trim() &&
        draftAddress.city.trim() &&
        draftAddress.state.trim(),
    );
  }, [method, officeId, addressMode, selectedAddress, draftAddress]);

  async function useGpsLocation() {
    if (!navigator.geolocation) {
      setGpsStatus("GPS is not supported on this device.");
      return;
    }

    setGpsLoading(true);
    setGpsStatus("Finding your location...");
    setAddressMode("gps");
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setGpsStatus("Reading district and address from your pin...");

        try {
          const response = await fetch(
            `/api/geocode/reverse?lat=${encodeURIComponent(String(latitude))}&lng=${encodeURIComponent(String(longitude))}`,
          );
          const data = await response.json();
          if (!response.ok || !data.place) {
            throw new Error(data.error || "Could not resolve this GPS location.");
          }

          const place = data.place as {
            line1: string;
            line2?: string;
            city: string;
            state: string;
            postalCode?: string;
            country?: string;
            displayName?: string;
            province?: string;
          };
          const matched = data.matchedZone as
            | { district: string; province: string; fee: number }
            | null
            | undefined;

          const districtName = String(
            matched?.district || place.state || "",
          ).trim();
          const zone =
            matched ||
            deliveryZones.find(
              (item) => item.district.toLowerCase() === districtName.toLowerCase(),
            );

          setDraftAddress({
            ...emptyAddress,
            id: `gps-${Date.now()}`,
            label: "GPS location",
            fullName: contactName || "Customer",
            phone: contactPhone || "",
            line1: place.line1 || `Near ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
            line2: place.line2 || "",
            city: place.city || "Kigali",
            state: zone?.district || districtName || "Nyarugenge",
            postalCode: place.postalCode || "00000",
            country: place.country || "Rwanda",
            lat: latitude,
            lng: longitude,
            isGps: true,
          });

          if (zone) {
            setGpsStatus(
              `Detected ${zone.district} (${zone.province}). Delivery fee ${formatPrice(zone.fee)}. Confirm the address and map below.`,
            );
          } else if (districtName) {
            setGpsStatus(
              `Location found near ${districtName}, but that district is not in the delivery list. Pick a supported district below.`,
            );
          } else {
            setGpsStatus(
              `Pin found. Choose your district from the list so we can match the delivery fee.`,
            );
          }
        } catch (err) {
          setDraftAddress({
            ...emptyAddress,
            id: `gps-${Date.now()}`,
            label: "GPS location",
            fullName: contactName || "Customer",
            phone: contactPhone || "",
            line1: `Near GPS pin ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
            city: "Kigali",
            state: deliveryZones[0]?.district || "Nyarugenge",
            lat: latitude,
            lng: longitude,
            isGps: true,
          });
          setGpsStatus(
            err instanceof Error
              ? `${err.message} Choose your district manually.`
              : "Could not read address details. Choose your district manually.",
          );
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsStatus("Could not access GPS. Allow location permission or enter your address manually.");
        setGpsLoading(false);
        setAddressMode("new");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function saveDraftAddress() {
    if (
      !draftAddress.fullName.trim() ||
      !draftAddress.phone.trim() ||
      !draftAddress.line1.trim() ||
      !draftAddress.state.trim()
    ) {
      setError("Please fill name, phone, street address, and district.");
      return false;
    }

    const zoneExists = deliveryZones.some(
      (zone) => zone.district.toLowerCase() === draftAddress.state.trim().toLowerCase(),
    );
    if (deliveryZones.length > 0 && !zoneExists) {
      setError("Choose a district from the delivery list set in admin.");
      return false;
    }

    const saved: SavedAddress = {
      ...draftAddress,
      id: draftAddress.id || `addr-${Date.now()}`,
      label: draftAddress.isGps ? "GPS location" : draftAddress.label || "New address",
    };

    setAddresses((current) => {
      const exists = current.some((item) => item.id === saved.id);
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current];
    });
    setSelectedAddressId(saved.id);
    setAddressMode("saved");
    setError("");
    return true;
  }

  function goToDetails() {
    setError("");
    if (!canContinueDelivery) {
      setError(
        method === "pickup"
          ? "Select a pickup office to continue."
          : "Select, add, or locate a delivery address.",
      );
      return;
    }

    if (method === "delivery" && (addressMode === "new" || addressMode === "gps")) {
      if (!saveDraftAddress()) return;
    }

    if (!contactName && selectedAddress?.fullName) {
      setContactName(selectedAddress.fullName);
    }
    if (!contactPhone && selectedAddress?.phone) {
      setContactPhone(selectedAddress.phone);
    }

    setStep(2);
  }

  function goToConfirm() {
    setError("");
    if (!contactName.trim() || !contactPhone.trim() || !contactEmail.trim()) {
      setError("Enter your name, phone number, and email.");
      return;
    }
    if (!contactEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setStep(3);
  }

  useEffect(() => {
    if (!pendingOrderId) return;

    let stopped = false;
    let tries = 0;

    async function poll() {
      tries += 1;
      try {
        const response = await fetch(
          `/api/payments/status?order=${encodeURIComponent(pendingOrderId!)}`,
        );
        if (!response.ok) return;
        const data = await response.json();
        if (stopped) return;

        if (data.paymentStatus === "paid") {
          clearCart();
          router.push(`/checkout/success?order=${pendingOrderId}`);
          return;
        }

        if (data.paymentStatus === "failed") {
          setError("Payment failed or was declined. You can try again.");
          setSubmitting(false);
          setPendingOrderId(null);
          return;
        }

        if (tries >= 40) {
          setPaymentHint(
            "Still waiting for confirmation. You can keep this page open or check your order status later.",
          );
        }
      } catch {
        // keep polling
      }
    }

    poll();
    const timer = window.setInterval(poll, 3000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [pendingOrderId, clearCart, router]);

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    setPaymentHint("");

    const order = {
      id: `SL-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      method,
      office: selectedOffice ?? null,
      address: method === "delivery" ? activeDeliveryAddress ?? null : null,
      contactName,
      contactPhone,
      contactEmail,
      contactNotes,
      paymentMethod,
      items,
      subtotal: Math.round(subtotal),
      shipping: Math.round(shipping),
      total: Math.round(total),
      createdAt: new Date().toISOString(),
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Could not start payment");
      }

      sessionStorage.setItem(
        "smartlink-last-order",
        JSON.stringify({
          ...order,
          paymentStatus: data.paymentStatus,
          paymentMethod: data.paymentMethod,
        }),
      );

      // Only clear the cart after payment is confirmed, or when leaving to a hosted
      // card/checkout page (cart is already snapshotted in sessionStorage).
      if (paymentMethod === "cc") {
        const cardUrl = data.gatewayUrl || data.redirectTo || data.checkoutUrl;
        if (cardUrl) {
          clearCart();
          window.location.href = cardUrl;
          return;
        }
        throw new Error("Card checkout URL was missing. Please try again.");
      }

      if (data.fallbackHosted && data.checkoutUrl) {
        clearCart();
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.paymentStatus === "paid") {
        clearCart();
        router.push(`/checkout/success?order=${order.id}`);
        return;
      }

      // MoMo / pending: keep cart until success page confirms payment.
      setPaymentHint(
        data.message ||
          "Approve the Mobile Money prompt on your phone. Confirming payment…",
      );
      router.push(`/checkout/success?order=${encodeURIComponent(order.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start payment. Please try again.");
      setSubmitting(false);
    }
  }

  if (!ready) {
    return (
      <div className="sl-width py-16 text-center text-muted">
        Loading checkout...
      </div>
    );
  }

  if (itemCount === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-brand-deep">Your cart is empty</h1>
        <p className="mt-2 text-muted">Add products before continuing to checkout.</p>
        <Link
          href="/shop"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Browse shop
        </Link>
      </div>
    );
  }

  return (
    <div className="sl-width py-6 pb-8 sm:py-10">
      <div className="mb-6 max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">Checkout</p>
        <h1 className="mt-2 text-3xl font-bold text-brand-deep sm:text-4xl">
          Delivery & pickup
        </h1>
        <p className="mt-2 text-muted">
          Choose office pickup at {company.location}, or deliver to your address / GPS location.
        </p>
        {customer ? (
          <p className="mt-3 rounded-xl border border-accent/20 bg-brand-soft px-3 py-2 text-sm text-brand-deep">
            Signed in as <span className="font-semibold">{customer.name}</span>
            {accountAddresses.length > 0
              ? " · your saved addresses are ready below."
              : " · add an address for faster delivery next time."}{" "}
            <Link href="/account/addresses" className="font-semibold text-brand underline">
              Manage addresses
            </Link>
          </p>
        ) : (
          <p className="mt-3 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-muted">
            <Link
              href="/account/login?next=/checkout"
              className="font-semibold text-brand underline"
            >
              Sign in
            </Link>{" "}
            or{" "}
            <Link
              href="/account/register?next=/checkout"
              className="font-semibold text-brand underline"
            >
              create an account
            </Link>{" "}
            to save addresses and track orders.
          </p>
        )}
      </div>

      <CheckoutSteps current={step} />

      <div className="grid gap-8 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="space-y-5">
          {step === 1 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMethod("delivery")}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    method === "delivery"
                      ? "border-accent bg-brand-soft shadow-sm"
                      : "border-border bg-surface hover:border-accent/40",
                  )}
                >
                  <p className="font-semibold text-brand-deep">Home delivery</p>
                  <p className="mt-1 text-sm text-muted">
                    Deliver to a saved address, new address, or your GPS location.
                  </p>
                  <p className="mt-2 text-xs font-medium text-brand">
                    Fee by district
                    {matchedZone
                      ? ` · ${matchedZone.district} ${formatPrice(districtFee)}`
                      : ` · from ${formatPrice(
                          deliveryZones.length
                            ? Math.min(...deliveryZones.map((z) => z.fee))
                            : fallbackDeliveryFee,
                        )}`}
                    {" · "}
                    Free over {formatPrice(freeDeliveryMinimum)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("pickup")}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    method === "pickup"
                      ? "border-accent bg-brand-soft shadow-sm"
                      : "border-border bg-surface hover:border-accent/40",
                  )}
                >
                  <p className="font-semibold text-brand-deep">Pick up at office</p>
                  <p className="mt-1 text-sm text-muted">
                    Collect at Smart Link Technologies near Makuza Plaza.
                  </p>
                  <p className="mt-2 text-xs font-medium text-brand">Free pickup</p>
                </button>
              </div>

              {method === "pickup" ? (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-brand-deep">Select pickup office</h2>
                  {pickupOffices.map((office) => (
                    <button
                      key={office.id}
                      type="button"
                      onClick={() => setOfficeId(office.id)}
                      className={cn(
                        "w-full rounded-2xl border p-4 text-left transition",
                        officeId === office.id
                          ? "border-accent bg-white shadow-sm"
                          : "border-border bg-surface",
                      )}
                    >
                      <p className="font-semibold text-foreground">{office.name}</p>
                      <p className="mt-1 text-sm text-muted">
                        {office.address}, {office.city}
                      </p>
                      <p className="mt-1 text-sm text-muted">{office.hours}</p>
                      <p className="mt-1 text-sm font-medium text-brand">{office.phone}</p>
                      <p className="mt-2 text-xs text-muted">{office.note}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["saved", "Saved addresses"],
                        ["new", "Add address"],
                        ["gps", "Use GPS"],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setAddressMode(mode);
                          if (mode === "gps") useGpsLocation();
                          if (mode === "new") {
                            setDraftAddress(emptyAddress);
                            setGpsStatus("");
                          }
                        }}
                        className={cn(
                          "rounded-full px-4 py-2 text-sm font-semibold transition",
                          addressMode === mode
                            ? "bg-accent text-white"
                            : "bg-brand-soft text-foreground",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {addressMode === "saved" ? (
                    <div className="space-y-3">
                      {addresses.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-center">
                          <p className="text-sm text-muted">
                            No saved addresses yet. Add one or use GPS.
                          </p>
                          <button
                            type="button"
                            onClick={() => setAddressMode("new")}
                            className="mt-3 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
                          >
                            Add address
                          </button>
                        </div>
                      ) : null}
                      {addresses.map((address) => (
                        <button
                          key={address.id}
                          type="button"
                          onClick={() => setSelectedAddressId(address.id)}
                          className={cn(
                            "w-full rounded-2xl border p-4 text-left transition",
                            selectedAddressId === address.id
                              ? "border-accent bg-white shadow-sm"
                              : "border-border bg-surface",
                          )}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-semibold text-foreground">{address.label}</p>
                            {address.isGps ? (
                              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase text-accent">
                                GPS
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm text-muted">{address.fullName}</p>
                          <p className="mt-1 text-sm text-muted">{formatAddress(address)}</p>
                          <p className="mt-1 text-sm text-brand">{address.phone}</p>
                          {address.state ? (
                            <p className="mt-2 text-xs font-medium text-muted">
                              District: {address.state}
                              {(() => {
                                const zone = deliveryZones.find(
                                  (item) =>
                                    item.district.toLowerCase() ===
                                    address.state.toLowerCase(),
                                );
                                return zone
                                  ? ` · Delivery ${formatPrice(zone.fee)}`
                                  : "";
                              })()}
                            </p>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
                      <h2 className="text-lg font-bold text-brand-deep">
                        {addressMode === "gps" ? "Confirm GPS address" : "Add delivery address"}
                      </h2>
                      {gpsStatus ? (
                        <p className="mt-2 text-sm text-muted">{gpsStatus}</p>
                      ) : null}
                      {typeof draftAddress.lat === "number" &&
                      typeof draftAddress.lng === "number" ? (
                        <LocationMap
                          lat={draftAddress.lat}
                          lng={draftAddress.lng}
                          label={draftAddress.line1 || draftAddress.state}
                          className="mt-4"
                        />
                      ) : null}
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <Field
                          label="Full name"
                          value={draftAddress.fullName}
                          onChange={(value) =>
                            setDraftAddress((current) => ({ ...current, fullName: value }))
                          }
                        />
                        <Field
                          label="Phone"
                          value={draftAddress.phone}
                          onChange={(value) =>
                            setDraftAddress((current) => ({ ...current, phone: value }))
                          }
                        />
                        <div className="sm:col-span-2">
                          <Field
                            label="Street address"
                            value={draftAddress.line1}
                            onChange={(value) =>
                              setDraftAddress((current) => ({ ...current, line1: value }))
                            }
                          />
                        </div>
                        <Field
                          label="Landmark / house"
                          value={draftAddress.line2 ?? ""}
                          onChange={(value) =>
                            setDraftAddress((current) => ({ ...current, line2: value }))
                          }
                        />
                        <label className="block text-sm">
                          <span className="mb-1.5 block font-medium text-foreground">
                            District
                          </span>
                          <select
                            value={draftAddress.state}
                            onChange={(event) =>
                              setDraftAddress((current) => ({
                                ...current,
                                state: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-foreground outline-none focus:border-brand"
                            required
                          >
                            <option value="">Select district</option>
                            {deliveryZones.map((zone) => (
                              <option key={zone.district} value={zone.district}>
                                {zone.district} ({zone.province}) — {formatPrice(zone.fee)}
                              </option>
                            ))}
                          </select>
                          {matchedZone ? (
                            <span className="mt-1.5 block text-xs text-muted">
                              Matched delivery fee for {matchedZone.district}:{" "}
                              {formatPrice(matchedZone.fee)}
                            </span>
                          ) : null}
                        </label>
                        <Field
                          label="City"
                          value={draftAddress.city}
                          onChange={(value) =>
                            setDraftAddress((current) => ({ ...current, city: value }))
                          }
                        />
                        <Field
                          label="Label"
                          value={draftAddress.label}
                          onChange={(value) =>
                            setDraftAddress((current) => ({ ...current, label: value }))
                          }
                        />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void useGpsLocation()}
                          disabled={gpsLoading}
                          className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60"
                        >
                          {gpsLoading ? "Detecting location..." : "Refresh GPS"}
                        </button>
                        <button
                          type="button"
                          onClick={saveDraftAddress}
                          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
                        >
                          Save address
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

              <button
                type="button"
                onClick={goToDetails}
                className="w-full rounded-full bg-accent py-3.5 text-sm font-semibold text-white transition hover:bg-accent-hover sm:w-auto sm:px-8"
              >
                Continue to details
              </button>
            </>
          ) : null}

          {step === 2 ? (
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
              <h2 className="text-lg font-bold text-brand-deep">Contact details</h2>
              <p className="mt-1 text-sm text-muted">
                We will use this to confirm pickup or delivery in Kigali.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Full name" value={contactName} onChange={setContactName} />
                <Field label="Phone number" value={contactPhone} onChange={setContactPhone} />
                <div className="sm:col-span-2">
                  <Field label="Email" value={contactEmail} onChange={setContactEmail} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Order notes (optional)
                  </label>
                  <textarea
                    value={contactNotes}
                    onChange={(event) => setContactNotes(event.target.value)}
                    rows={3}
                    className="w-full rounded-2xl border border-[#c8d5e3] bg-[linear-gradient(180deg,#f7fafc_0%,#eef3f8_100%)] px-3.5 py-3 text-sm text-brand-deep outline-none transition focus:border-brand focus:bg-white focus:shadow-[0_0_0_3px_rgba(10,47,82,0.12)]"
                    placeholder="Gate code, landmark, preferred pickup time..."
                  />
                </div>
              </div>
              {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border border-border px-5 py-3 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={goToConfirm}
                  className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  Continue to payment
                </button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <form
              onSubmit={placeOrder}
              className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
            >
              <h2 className="text-lg font-bold text-brand-deep">Pay securely</h2>
              <p className="mt-1 text-sm text-muted">
                Live XentriPay checkout · Mobile Money or card · Amount locked at{" "}
                {formatPrice(total)}.
              </p>

              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-xl bg-brand-soft p-3">
                  <p className="font-semibold text-foreground">
                    {method === "pickup" ? "Office pickup" : "Home delivery"}
                  </p>
                  {method === "pickup" && selectedOffice ? (
                    <p className="mt-1 text-muted">
                      {selectedOffice.name} · {selectedOffice.address}, {selectedOffice.city}
                    </p>
                  ) : null}
                  {method === "delivery" && selectedAddress ? (
                    <p className="mt-1 text-muted">{formatAddress(selectedAddress)}</p>
                  ) : null}
                </div>
                <p>
                  <span className="font-semibold text-foreground">Contact: </span>
                  {contactName} · {contactPhone} · {contactEmail}
                </p>
                {contactNotes ? (
                  <p>
                    <span className="font-semibold text-foreground">Notes: </span>
                    {contactNotes}
                  </p>
                ) : null}
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("momo")}
                  disabled={submitting}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    paymentMethod === "momo"
                      ? "border-accent bg-brand-soft shadow-sm"
                      : "border-border bg-background hover:border-accent/40",
                  )}
                >
                  <p className="font-semibold text-brand-deep">Mobile Money</p>
                  <p className="mt-1 text-sm text-muted">
                    MTN / Airtel prompt on {contactPhone || "your phone"}.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cc")}
                  disabled={submitting}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    paymentMethod === "cc"
                      ? "border-accent bg-brand-soft shadow-sm"
                      : "border-border bg-background hover:border-accent/40",
                  )}
                >
                  <p className="font-semibold text-brand-deep">Card</p>
                  <p className="mt-1 text-sm text-muted">
                    Visa / Mastercard via secure XentriPay card page.
                  </p>
                </button>
              </div>

              {paymentHint ? (
                <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900">
                  {paymentHint}
                  {pendingOrderId ? (
                    <span className="mt-1 block text-xs text-emerald-800/80">
                      Order {pendingOrderId} · waiting for confirmation…
                    </span>
                  ) : null}
                </p>
              ) : null}
              {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (submitting) return;
                    setStep(2);
                  }}
                  disabled={submitting}
                  className="rounded-full border border-border px-5 py-3 text-sm font-semibold disabled:opacity-60"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting
                    ? paymentMethod === "momo"
                      ? "Waiting for MoMo…"
                      : "Opening card payment…"
                    : paymentMethod === "momo"
                      ? `Pay with MoMo · ${formatPrice(total)}`
                      : `Pay with card · ${formatPrice(total)}`}
                </button>
              </div>
            </form>
          ) : null}
        </div>

        <aside className="h-fit rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <h2 className="text-xl font-bold text-brand-deep">Order summary</h2>
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div key={item.product.id} className="flex gap-3">
                <div className="relative h-14 w-14 overflow-hidden rounded-lg bg-[#eef1f7]">
                  <Image
                    {...mediaImageProps(item.product.image)}
                    alt={item.product.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.product.name}</p>
                  <p className="text-xs text-muted">Qty {item.quantity}</p>
                </div>
                <p className="text-sm font-semibold">
                  {formatPrice(item.product.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>{method === "pickup" ? "Pickup" : "Delivery"}</span>
              <span>
                {shipping === 0
                  ? "Free"
                  : `${formatPrice(shipping)}${
                      method === "delivery" && selectedDistrict
                        ? ` (${selectedDistrict})`
                        : ""
                    }`}
              </span>
            </div>
          </div>
          <div className="mt-4 flex justify-between border-t border-border pt-4 text-lg font-bold">
            <span>Total</span>
            <span className="text-brand">{formatPrice(total)}</span>
          </div>
          <Link href="/cart" className="mt-4 block text-center text-sm font-medium text-brand hover:underline">
            Back to cart
          </Link>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = label.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-[13px] font-semibold tracking-wide text-brand-deep"
      >
        {label}
      </label>
      <div className="group relative overflow-hidden rounded-2xl border border-[#c8d5e3] bg-[linear-gradient(180deg,#f7fafc_0%,#eef3f8_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition focus-within:border-brand focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(10,47,82,0.12)]">
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-brand/70 transition group-focus-within:bg-accent" />
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full bg-transparent px-3.5 py-3.5 text-sm text-brand-deep outline-none placeholder:text-[#8a9aab]"
        />
      </div>
    </div>
  );
}
