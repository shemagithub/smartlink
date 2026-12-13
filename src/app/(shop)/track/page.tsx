import { Suspense } from "react";
import { TrackOrderClient } from "@/components/orders/TrackOrderClient";
import { TrackPageSkeleton } from "@/components/ui/Skeleton";

export default function TrackOrderPage() {
  return (
    <div className="sl-width py-8 sm:py-10">
      <Suspense fallback={<TrackPageSkeleton />}>
        <TrackOrderClient />
      </Suspense>
    </div>
  );
}
