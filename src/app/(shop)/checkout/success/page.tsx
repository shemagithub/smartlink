import { Suspense } from "react";
import { CheckoutSuccessClient } from "@/components/checkout/CheckoutSuccessClient";
import { getStoreCompany } from "@backend/lib/settings";

export default async function CheckoutSuccessPage() {
  const company = await getStoreCompany();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-14 text-center text-muted">
          Loading order...
        </div>
      }
    >
      <CheckoutSuccessClient
        location={company.location}
        phones={[...company.phones]}
      />
    </Suspense>
  );
}
