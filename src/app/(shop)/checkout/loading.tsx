import { Skeleton } from "@/components/ui/Skeleton";

export default function CheckoutLoading() {
  return (
    <div className="sl-width py-8 sm:py-10" aria-busy="true" aria-label="Loading checkout">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" rounded="md" />
          <Skeleton className="h-9 w-48" rounded="md" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-32" rounded="md" />
            <Skeleton className="h-10 w-full" rounded="xl" />
            <Skeleton className="h-10 w-full" rounded="xl" />
            <Skeleton className="h-10 w-full" rounded="xl" />
            <Skeleton className="h-24 w-full" rounded="xl" />
          </div>
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-28" rounded="md" />
            <Skeleton className="h-16 w-full" rounded="xl" />
            <Skeleton className="h-16 w-full" rounded="xl" />
            <Skeleton className="h-11 w-full" rounded="full" />
          </div>
        </div>
      </div>
    </div>
  );
}
