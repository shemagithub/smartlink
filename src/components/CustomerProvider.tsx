"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { SavedAddress } from "@/data/checkout";

export type AccountCustomer = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt?: string;
};

type CustomerContextValue = {
  customer: AccountCustomer | null;
  addresses: SavedAddress[];
  loading: boolean;
  refresh: () => Promise<void>;
};

const CustomerContext = createContext<CustomerContextValue | null>(null);

function needsAddresses(pathname: string) {
  return pathname.startsWith("/checkout") || pathname.startsWith("/account");
}

function mapAddresses(raw: Array<SavedAddress & { isDefault?: boolean }> = []) {
  return raw.map((address) => ({
    id: address.id,
    label: address.label,
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2 || "",
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
  }));
}

export function CustomerProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [customer, setCustomer] = useState<AccountCustomer | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (withAddresses = false) => {
    try {
      const url = withAddresses
        ? "/api/account/me?include=addresses"
        : "/api/account/me";
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) {
        setCustomer(null);
        setAddresses([]);
        return;
      }
      const data = await response.json();
      setCustomer(data.customer ?? null);
      if (withAddresses) {
        setAddresses(mapAddresses(data.addresses || []));
      }
    } catch {
      setCustomer(null);
      setAddresses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Defer session check until idle so it never blocks first paint.
  useEffect(() => {
    let cancelled = false;
    const run = () => {
      if (!cancelled) void refresh(needsAddresses(pathname));
    };

    const idleId =
      typeof window !== "undefined" && "requestIdleCallback" in window
        ? window.requestIdleCallback(run, { timeout: 1800 })
        : undefined;
    const timeoutId = window.setTimeout(run, 1200);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
    };
    // Intentionally once on mount; pathname refreshes handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  // Re-check session after auth/account/checkout navigations.
  useEffect(() => {
    if (!needsAddresses(pathname)) return;
    void refresh(true);
  }, [pathname, refresh]);

  const value = useMemo(
    () => ({
      customer,
      addresses,
      loading,
      refresh: () => refresh(needsAddresses(pathname)),
    }),
    [customer, addresses, loading, refresh, pathname],
  );

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) {
    throw new Error("useCustomer must be used within CustomerProvider");
  }
  return ctx;
}
