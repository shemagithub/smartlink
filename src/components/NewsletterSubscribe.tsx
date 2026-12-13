"use client";

import { FormEvent, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Status = "idle" | "loading" | "ok" | "exists" | "invalid" | "error";

const MESSAGES: Record<Exclude<Status, "idle" | "loading">, string> = {
  ok: "Subscribed. Check your inbox for a confirmation email.",
  exists: "You're already on the list. We refreshed your subscription.",
  invalid: "Enter a valid email address.",
  error: "Could not subscribe right now. Please try again.",
};

export function NewsletterSubscribe() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fromQuery = searchParams.get("subscribe");
    if (!fromQuery) return;
    if (fromQuery === "ok" || fromQuery === "exists" || fromQuery === "invalid" || fromQuery === "error") {
      setStatus(fromQuery);
      setMessage(MESSAGES[fromQuery]);
      const next = new URLSearchParams(searchParams.toString());
      next.delete("subscribe");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }, [pathname, router, searchParams]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;

    const value = email.trim().toLowerCase();
    if (!value || !value.includes("@")) {
      setStatus("invalid");
      setMessage(MESSAGES.invalid);
      return;
    }

    setStatus("loading");
    setMessage("Subscribing…");

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email: value }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        status?: Status;
        message?: string;
        error?: string;
      };

      const nextStatus =
        data.status === "ok" ||
        data.status === "exists" ||
        data.status === "invalid" ||
        data.status === "error"
          ? data.status
          : response.ok
            ? "ok"
            : "error";

      setStatus(nextStatus);
      setMessage(data.message || data.error || MESSAGES[nextStatus]);
      if (nextStatus === "ok" || nextStatus === "exists") {
        setEmail("");
      }
    } catch {
      setStatus("error");
      setMessage(MESSAGES.error);
    }
  }

  const tone =
    status === "ok" || status === "exists"
      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
      : status === "invalid" || status === "error"
        ? "border-red-400/40 bg-red-500/15 text-red-100"
        : status === "loading"
          ? "border-white/20 bg-white/5 text-white/70"
          : "";

  return (
    <div className="w-full">
      <form
        className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-[1fr_auto]"
        onSubmit={onSubmit}
        noValidate
      >
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Your email"
          disabled={status === "loading"}
          className="w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-white/50 disabled:opacity-60 min-[380px]:rounded-none"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-deep transition hover:bg-brand-soft disabled:cursor-wait disabled:opacity-70 min-[380px]:rounded-none"
        >
          {status === "loading" ? "Sending…" : "Subscribe"}
        </button>
      </form>
      {message ? (
        <p
          role="status"
          aria-live="polite"
          className={`mt-3 rounded-xl border px-3 py-2 text-sm ${tone}`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
