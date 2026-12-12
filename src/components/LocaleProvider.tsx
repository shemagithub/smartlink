"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import {
  locales,
  regions,
  translate,
  type LocaleCode,
  type RegionCode,
} from "@/data/i18n";

type LocaleContextValue = {
  locale: LocaleCode;
  region: RegionCode;
  t: (key: string) => string;
  regionInfo: (typeof regions)[number];
  localeInfo: (typeof locales)[number];
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

/** Storefront is fixed to English + Rwanda (no language/region switcher). */
export function LocaleProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = "en";
  }, []);

  const value = useMemo(() => {
    const localeInfo = locales.find((item) => item.code === "en") ?? locales[0];
    const regionInfo = regions.find((item) => item.code === "rw") ?? regions[0];
    return {
      locale: "en" as LocaleCode,
      region: "rw" as RegionCode,
      t: (key: string) => translate("en", key),
      regionInfo,
      localeInfo,
    };
  }, []);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return context;
}
