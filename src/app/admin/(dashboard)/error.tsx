"use client";

import { useEffect } from "react";

export default function AdminDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin]", error.message, error.digest);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
      <h2 className="font-display text-xl font-bold text-white">Something went wrong</h2>
      <p className="mt-2 text-sm text-white/55">
        This admin page hit a server error. Try again, or restart web after updating the database
        schema.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-xs text-white/35">Digest {error.digest}</p>
      ) : null}
      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center rounded-xl bg-[#2f6fed] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2563eb]"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
