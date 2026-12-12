"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { StoreCompany } from "@backend/lib/mappers";

const QuickHelp = dynamic(
  () => import("@/components/QuickHelp").then((mod) => mod.QuickHelp),
  {
    ssr: false,
    loading: () => null,
  },
);

/** Load chat widget after idle / first interaction so it never competes with LCP. */
export function DeferredQuickHelp({
  company,
  telLinks,
}: {
  company: StoreCompany;
  telLinks: string[];
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;

    let cancelled = false;
    const enable = () => {
      if (!cancelled) setReady(true);
    };

    const idleId =
      typeof window !== "undefined" && "requestIdleCallback" in window
        ? window.requestIdleCallback(enable, { timeout: 4000 })
        : undefined;
    const timeoutId = window.setTimeout(enable, 3500);

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    for (const event of events) {
      window.addEventListener(event, enable, { once: true, passive: true });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      for (const event of events) {
        window.removeEventListener(event, enable);
      }
    };
  }, [ready]);

  if (!ready) return null;
  return <QuickHelp company={company} telLinks={telLinks} />;
}
