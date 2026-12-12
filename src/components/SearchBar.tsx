"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { SearchIcon } from "@/components/Icons";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  className?: string;
  defaultValue?: string;
  placeholder?: string;
  size?: "md" | "lg";
  showButton?: boolean;
  autoFocus?: boolean;
  onSubmitSuccess?: () => void;
};

export function SearchBar({
  className,
  defaultValue = "",
  placeholder,
  size = "md",
  showButton = false,
  autoFocus = false,
  onSubmitSuccess,
}: SearchBarProps) {
  const router = useRouter();
  const { t } = useLocale();
  const [query, setQuery] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (!autoFocus) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [autoFocus]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (!value) {
      router.push("/shop");
      onSubmitSuccess?.();
      return;
    }
    router.push(`/search?q=${encodeURIComponent(value)}`);
    onSubmitSuccess?.();
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={cn(
        "flex w-full items-center gap-3 rounded-full border border-[#e5e5ea] bg-[#f7f7f9] transition focus-within:border-accent/40 focus-within:bg-white focus-within:ring-4 focus-within:ring-accent/10",
        size === "lg" ? "px-5 py-3.5" : "px-4 py-2.5",
        className,
      )}
    >
      <SearchIcon className="h-5 w-5 shrink-0 text-muted" />
      <label htmlFor={inputId} className="sr-only" suppressHydrationWarning>
        Search
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder ?? t("searchPlaceholder")}
        className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted/70"
        suppressHydrationWarning
      />
      {showButton ? (
        <button
          type="submit"
          className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
        >
          {t("search")}
        </button>
      ) : null}
    </form>
  );
}
