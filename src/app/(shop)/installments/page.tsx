import type { Metadata } from "next";
import { DeferredInstallmentsWorkspace } from "@/components/DeferredInstallmentsWorkspace";
import { getCachedInstallmentPhones } from "@backend/lib/installments-cache";
import { getStoreCompany } from "@backend/lib/settings";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "iPhone Installment Plans & Top-up",
  description:
    "Choose one clear tool: installment calculator and chatbot, or top-up trade-in with About and Parts & Service screenshots.",
};

export default async function InstallmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ phone?: string; price?: string; target?: string }>;
}) {
  const params = await searchParams;
  const [company, installmentPhones] = await Promise.all([
    getStoreCompany(),
    getCachedInstallmentPhones(),
  ]);

  const initialPhoneId =
    params.phone && installmentPhones.some((phone) => phone.id === params.phone)
      ? params.phone
      : undefined;

  const parsedPrice = params.price ? Number(params.price) : NaN;
  const initialPrice =
    Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : undefined;

  const initialTargetPhoneId =
    params.target && installmentPhones.some((phone) => phone.id === params.target)
      ? params.target
      : undefined;

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-3 py-5 sm:px-6 sm:py-10 lg:px-8">
      <DeferredInstallmentsWorkspace
        initialPhoneId={initialPhoneId}
        initialPrice={initialPrice}
        initialTargetPhoneId={initialTargetPhoneId}
        whatsappPhone={company.phones[0]}
      />
    </div>
  );
}
