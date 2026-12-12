export default function ShopLoading() {
  return (
    <div className="sl-width py-10" aria-busy="true">
      <div className="h-10 w-48 animate-pulse rounded-full bg-surface" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[3/4] animate-pulse rounded-2xl bg-surface"
          />
        ))}
      </div>
    </div>
  );
}
