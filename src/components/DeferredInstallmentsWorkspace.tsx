"use client";

import dynamic from "next/dynamic";

const InstallmentsWorkspace = dynamic(
  () =>
    import("@/components/installments/InstallmentsWorkspace").then(
      (mod) => mod.InstallmentsWorkspace,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="min-h-[28rem] animate-pulse rounded-3xl border border-border bg-surface"
        aria-hidden
      />
    ),
  },
);

export function DeferredInstallmentsWorkspace({
  initialPhoneId,
  initialPrice,
  initialTargetPhoneId,
  whatsappPhone,
}: {
  initialPhoneId?: string;
  initialPrice?: number;
  initialTargetPhoneId?: string;
  whatsappPhone: string;
}) {
  return (
    <InstallmentsWorkspace
      initialPhoneId={initialPhoneId}
      initialPrice={initialPrice}
      initialTargetPhoneId={initialTargetPhoneId}
      whatsappPhone={whatsappPhone}
    />
  );
}
