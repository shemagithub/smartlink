import { Suspense } from "react";
import { TrackOrderClient } from "@/components/orders/TrackOrderClient";

export default function TrackOrderPage() {
  return (
    <div className="sl-width py-8 sm:py-10">
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
            Loading tracker…
          </div>
        }
      >
        <TrackOrderClient />
      </Suspense>
    </div>
  );
}
