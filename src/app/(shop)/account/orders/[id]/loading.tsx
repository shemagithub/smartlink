import { OrderTrackSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function AccountOrderDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-6" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" rounded="md" />
        <Skeleton className="h-8 w-40" rounded="md" />
        <Skeleton className="h-3 w-64 max-w-full" rounded="md" />
      </div>
      <OrderTrackSkeleton />
    </div>
  );
}
