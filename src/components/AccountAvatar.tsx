"use client";

import Image from "next/image";
import { UserIcon } from "@/components/Icons";
import { cn } from "@/lib/utils";

export function getNameInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function AccountAvatar({
  name,
  avatarUrl,
  size = "md",
  className,
}: {
  name?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dim =
    size === "sm" ? "h-6 w-6 text-[10px]" : size === "lg" ? "h-9 w-9 text-sm" : "h-8 w-8 text-[11px]";

  if (!name) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full text-foreground",
          dim,
          className,
        )}
      >
        <UserIcon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
      </span>
    );
  }

  if (avatarUrl) {
    return (
      <span className={cn("relative inline-flex overflow-hidden rounded-full ring-2 ring-white", dim, className)}>
        <Image
          src={avatarUrl}
          alt=""
          fill
          className="object-cover"
          sizes="36px"
          unoptimized={avatarUrl.startsWith("/uploads/") || avatarUrl.startsWith("http")}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-[linear-gradient(135deg,#0a2f52_0%,#06192d_100%)] font-bold tracking-wide text-white shadow-[0_4px_10px_rgba(6,25,45,0.22)]",
        dim,
        className,
      )}
      aria-hidden="true"
    >
      {getNameInitials(name)}
    </span>
  );
}
