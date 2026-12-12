"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@backend/actions/admin";
import {
  IconBell,
  IconBox,
  IconBrand,
  IconCart,
  IconGrid,
  IconMail,
  IconMenu,
  IconPin,
  IconSearch,
  IconSettings,
  IconStore,
  IconTag,
  IconMoney,
  IconTrend,
  IconUsers,
} from "@/components/admin/AdminIcons";
import { cn } from "@/lib/utils";

const navSections = [
  {
    title: "Dashboard",
    items: [{ href: "/admin", label: "Overview", icon: IconGrid }],
  },
  {
    title: "Catalog",
    items: [
      { href: "/admin/products", label: "Products", icon: IconBox },
      { href: "/admin/categories", label: "Categories", icon: IconTag },
      { href: "/admin/brands", label: "Brands", icon: IconBrand },
      { href: "/admin/installments", label: "Installments", icon: IconTrend },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: IconCart },
      { href: "/admin/finance", label: "Finance", icon: IconTrend },
      { href: "/admin/payouts", label: "Withdraw / Payouts", icon: IconMoney },
      { href: "/admin/customers", label: "Customers", icon: IconUsers },
      { href: "/admin/subscribers", label: "Subscribers", icon: IconMail },
    ],
  },
  {
    title: "Store",
    items: [
      { href: "/admin/hero", label: "Hero", icon: IconTrend },
      { href: "/admin/pickup", label: "Pickup", icon: IconPin },
      { href: "/admin/delivery", label: "Delivery fees", icon: IconPin },
      { href: "/admin/settings", label: "Settings", icon: IconSettings },
    ],
  },
];

export function AdminShell({
  children,
  adminName,
  pendingOrders = 0,
  logoUrl = "/smartlink-logo.png",
}: {
  children: React.ReactNode;
  adminName: string;
  pendingOrders?: number;
  logoUrl?: string;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function isActive(href: string) {
    return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  }

  return (
    <div className="admin-app h-dvh overflow-hidden bg-[#08111f] text-[#e8eef7]">
      <div className="flex h-full min-h-0">
        {sidebarOpen ? (
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 bg-black/55 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex h-dvh w-[260px] shrink-0 flex-col overflow-hidden border-r border-white/8 bg-[#0b1628] transition-transform duration-200 lg:static lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="shrink-0 border-b border-white/8 px-5 py-5">
            <div className="flex items-center justify-between gap-3">
              <Link href="/admin" className="inline-flex items-center gap-3">
                <Image
                  src={logoUrl || "/smartlink-logo.png"}
                  alt="Smart Link"
                  width={120}
                  height={90}
                  className="h-9 w-auto object-contain brightness-0 invert"
                  priority
                  unoptimized={
                    logoUrl.startsWith("/uploads/") || logoUrl.startsWith("http")
                  }
                />
              </Link>
              <button
                type="button"
                className="rounded-lg border border-white/10 p-2 text-white/70 hover:bg-white/5 lg:hidden"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
              >
                <IconMenu className="h-4 w-4" />
              </button>
            </div>
          </div>

          <nav className="admin-sidebar-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4">
            {navSections.map((section) => (
              <div key={section.title} className="min-w-0">
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">
                  {section.title}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                          active
                            ? "bg-[#2f6fed] text-white shadow-[0_8px_24px_rgba(47,111,237,0.28)]"
                            : "text-white/65 hover:bg-white/5 hover:text-white",
                        )}
                      >
                        <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-white" : "text-white/45")} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-white/8 p-4">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/65 transition hover:bg-white/5 hover:text-white"
            >
              <IconStore className="h-[18px] w-[18px] shrink-0 text-white/45" />
              <span className="truncate">View storefront</span>
            </Link>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="z-30 flex shrink-0 items-center gap-3 border-b border-white/8 bg-[#0b1628]/95 px-4 py-3 backdrop-blur-md sm:px-6">
            <button
              type="button"
              className="rounded-xl border border-white/10 p-2.5 text-white/70 hover:bg-white/5 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <IconMenu />
            </button>

            <form action="/admin/products" className="relative hidden min-w-0 flex-1 md:block">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
              <input
                name="q"
                placeholder="Search products…"
                className="w-full max-w-xl rounded-xl border border-white/10 bg-[#111d31] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#2f6fed]/60"
              />
            </form>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Link
                href="/admin/orders"
                className="relative rounded-xl border border-white/10 bg-[#111d31] p-2.5 text-white/70 hover:bg-white/5"
                aria-label="Pending orders"
              >
                <IconBell className="h-4 w-4" />
                {pendingOrders > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2f6fed] px-1 text-[10px] font-bold text-white">
                    {pendingOrders > 9 ? "9+" : pendingOrders}
                  </span>
                ) : null}
              </Link>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111d31] py-1.5 pl-1.5 pr-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2f6fed] text-xs font-bold text-white">
                  {adminName.slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-xs font-semibold text-white">{adminName}</p>
                  <p className="text-[11px] text-white/45">Administrator</p>
                </div>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="ml-1 rounded-md px-2 py-1 text-[11px] font-semibold text-white/55 hover:bg-white/5 hover:text-white"
                  >
                    Logout
                  </button>
                </form>
              </div>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-[28px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-white/50">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/8 bg-[#0f1b2e] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AdminStat({
  label,
  value,
  hint,
  icon,
  accent = "#2f6fed",
  spark = [8, 12, 9, 14, 11, 16, 13],
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: string;
  spark?: number[];
}) {
  const max = Math.max(...spark, 1);
  const points = spark
    .map((n, i) => {
      const x = (i / Math.max(spark.length - 1, 1)) * 64;
      const y = 28 - (n / max) * 22;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <AdminCard className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ background: `${accent}22`, color: accent }}
        >
          {icon}
        </div>
        <svg width="72" height="32" viewBox="0 0 64 32" className="opacity-90">
          <polyline
            fill="none"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        </svg>
      </div>
      <p className="mt-4 text-sm text-white/50">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-white">{value}</p>
      {hint ? <p className="mt-2 text-xs font-medium" style={{ color: accent }}>{hint}</p> : null}
    </AdminCard>
  );
}

export function AdminButton({
  children,
  href,
  variant = "primary",
}: {
  children: React.ReactNode;
  href?: string;
  variant?: "primary" | "ghost" | "danger";
}) {
  const className = cn(
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition",
    variant === "primary" && "bg-[#2f6fed] text-white hover:bg-[#2563eb]",
    variant === "ghost" && "border border-white/10 bg-white/5 text-white hover:bg-white/10",
    variant === "danger" && "border border-red-400/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return <span className={className}>{children}</span>;
}

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70";

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  placeholder,
  step,
  min,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  placeholder?: string;
  step?: string;
  min?: string | number;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-white/70">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        step={step}
        min={min}
        className={fieldClass}
      />
    </label>
  );
}

export function TextArea({
  label,
  name,
  defaultValue,
  required,
  rows = 4,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-white/70">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        required={required}
        rows={rows}
        className={fieldClass}
      />
      {hint ? <span className="mt-1 block text-xs text-white/40">{hint}</span> : null}
    </label>
  );
}

export function SelectField({
  label,
  name,
  defaultValue,
  options,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
  required?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-white/70">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        required={required}
        className={fieldClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#0f1b2e]">
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckField({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium text-white/75">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-4 w-4 accent-[#2f6fed]"
      />
      {label}
    </label>
  );
}

export function SubmitButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="rounded-xl bg-[#2f6fed] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2563eb]"
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const value = status.toLowerCase();
  const tone =
    value === "delivered" ||
    value === "confirmed" ||
    value === "ready" ||
    value === "success" ||
    value === "successful" ||
    value === "completed" ||
    value === "paid"
      ? "bg-emerald-500/15 text-emerald-300"
      : value === "cancelled" || value === "canceled" || value === "failed" || value === "reversed"
        ? "bg-red-500/15 text-red-300"
        : value === "pending" || value === "awaiting_payment" || value === "processing"
          ? "bg-amber-500/15 text-amber-300"
          : "bg-[#2f6fed]/15 text-[#8eb6ff]";

  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize", tone)}>
      {status}
    </span>
  );
}
