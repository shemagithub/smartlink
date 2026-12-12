import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">404</p>
      <h1 className="mt-3 text-3xl font-bold text-brand-deep sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 text-muted">
        That product or page is unavailable. Browse the latest electronics instead.
      </p>
      <Link
        href="/shop"
        className="mt-8 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
      >
        Back to shop
      </Link>
    </div>
  );
}
