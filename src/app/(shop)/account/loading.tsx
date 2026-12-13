import { Skeleton } from "@/components/ui/Skeleton";

export default function AccountLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading account">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" rounded="md" />
        <Skeleton className="h-9 w-48" rounded="md" />
        <Skeleton className="h-3 w-56" rounded="md" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-border bg-surface p-4 space-y-2">
            <Skeleton className="h-3 w-16" rounded="md" />
            <Skeleton className="h-6 w-12" rounded="md" />
            <Skeleton className="h-3 w-28" rounded="md" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <Skeleton className="h-5 w-32" rounded="md" />
        <Skeleton className="h-24 w-full" rounded="xl" />
      </div>
    </div>
  );
}
