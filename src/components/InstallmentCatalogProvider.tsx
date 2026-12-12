"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  findInstallmentPhone,
  installmentPhones as fallbackPhones,
  type InstallmentPhone,
} from "@/data/installments";

const InstallmentCatalogContext = createContext<InstallmentPhone[]>(fallbackPhones);

export function InstallmentCatalogProvider({
  phones,
  children,
}: {
  phones: InstallmentPhone[];
  children: ReactNode;
}) {
  const value = useMemo(
    () => (phones.length ? phones : fallbackPhones),
    [phones],
  );
  return (
    <InstallmentCatalogContext.Provider value={value}>
      {children}
    </InstallmentCatalogContext.Provider>
  );
}

export function useInstallmentPhones() {
  return useContext(InstallmentCatalogContext);
}

export function useFindInstallmentPhone() {
  const phones = useInstallmentPhones();
  return (query: string) => findInstallmentPhone(query, phones);
}
