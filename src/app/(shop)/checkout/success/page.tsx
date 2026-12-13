import { Suspense } from "react";
import { CheckoutSuccessClient } from "@/components/checkout/CheckoutSuccessClient";
import { CheckoutSuccessSkeleton } from "@/components/ui/Skeleton";
import { getStoreCompany } from "@backend/lib/settings";

export default async function CheckoutSuccessPage() {
  const company = await getStoreCompany();

  return (
    <Suspense fallback={<CheckoutSuccessSkeleton />}>
      <CheckoutSuccessClient
        location={company.location}
        phones={[...company.phones]}
      />
    </Suspense>
  );
}
