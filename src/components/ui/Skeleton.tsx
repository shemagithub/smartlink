import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  rounded = "xl",
}: {
  className?: string;
  rounded?: "md" | "xl" | "2xl" | "full" | "none";
}) {
  const radius =
    rounded === "full"
      ? "rounded-full"
      : rounded === "2xl"
        ? "rounded-2xl"
        : rounded === "md"
          ? "rounded-md"
          : rounded === "none"
            ? ""
            : "rounded-xl";

  return (
    <div
      className={cn("skeleton-shimmer bg-brand-soft/80", radius, className)}
      aria-hidden="true"
    />
  );
}

export function SkeletonText({
  lines = 2,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn("h-3", index === lines - 1 ? "w-2/3 max-w-[12rem]" : "w-full")}
          rounded="md"
        />
      ))}
    </div>
  );
}

export function OrderTrackSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface",
        compact ? "p-4" : "p-4 sm:p-5",
      )}
      aria-busy="true"
      aria-label="Loading order"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" rounded="md" />
          <Skeleton className="h-6 w-48" rounded="md" />
          <Skeleton className="h-3 w-36" rounded="md" />
        </div>
        <div className="space-y-2 text-right">
          <Skeleton className="ml-auto h-5 w-20" rounded="md" />
          <Skeleton className="ml-auto h-6 w-16" rounded="full" />
        </div>
      </div>

      <div className="mt-5 space-y-3 rounded-2xl border border-border bg-brand-soft/30 p-4">
        <Skeleton className="h-4 w-28" rounded="md" />
        <Skeleton className="h-5 w-40" rounded="md" />
        {Array.from({ length: compact ? 3 : 5 }).map((_, index) => (
          <div key={index} className="flex gap-3">
            <Skeleton className="h-7 w-7 shrink-0" rounded="full" />
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-3.5 w-32" rounded="md" />
              {!compact ? <Skeleton className="h-3 w-48" rounded="md" /> : null}
            </div>
          </div>
        ))}
      </div>

      {!compact ? (
        <div className="mt-5 space-y-3 border-t border-border pt-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 shrink-0" rounded="xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40" rounded="md" />
                <Skeleton className="h-3 w-16" rounded="md" />
              </div>
              <Skeleton className="h-3.5 w-14" rounded="md" />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function TrackPageSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-6" aria-busy="true" aria-label="Loading tracker">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" rounded="md" />
        <Skeleton className="h-9 w-64 max-w-full" rounded="md" />
        <SkeletonText lines={2} />
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <Skeleton className="h-10 w-full" rounded="xl" />
        <Skeleton className="h-10 w-full" rounded="xl" />
        <Skeleton className="h-11 w-full" rounded="full" />
      </div>
      <OrderTrackSkeleton />
    </div>
  );
}

export function CheckoutSuccessSkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14" aria-busy="true">
      <div className="mx-auto max-w-md space-y-3 text-center">
        <Skeleton className="mx-auto h-3 w-28" rounded="md" />
        <Skeleton className="mx-auto h-9 w-72 max-w-full" rounded="md" />
        <Skeleton className="mx-auto h-4 w-56 max-w-full" rounded="md" />
      </div>
      <div className="mt-8">
        <OrderTrackSkeleton />
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Skeleton className="h-11 w-36" rounded="full" />
        <Skeleton className="h-11 w-36" rounded="full" />
      </div>
    </div>
  );
}

export function ShopGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="sl-width py-10" aria-busy="true" aria-label="Loading products">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" rounded="md" />
          <Skeleton className="h-8 w-48" rounded="md" />
        </div>
        <Skeleton className="h-10 w-32" rounded="full" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-border bg-surface">
            <Skeleton className="aspect-[3/4] w-full" rounded="none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-3.5 w-3/4" rounded="md" />
              <Skeleton className="h-3 w-1/2" rounded="md" />
              <Skeleton className="h-4 w-20" rounded="md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccountOrdersSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading orders">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" rounded="md" />
        <Skeleton className="h-8 w-40" rounded="md" />
        <Skeleton className="h-3 w-64 max-w-full" rounded="md" />
      </div>
      <div className="space-y-4">
        <OrderTrackSkeleton compact />
        <OrderTrackSkeleton compact />
      </div>
    </div>
  );
}
