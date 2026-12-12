"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AccountAvatar } from "@/components/AccountAvatar";
import { useCart } from "@/components/CartProvider";
import { useCustomer } from "@/components/CustomerProvider";
import { useLocale } from "@/components/LocaleProvider";
import { CartIcon, UserIcon } from "@/components/Icons";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

function HomeIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShopIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 8h16l-1.2 11.2A2 2 0 0 1 16.8 21H7.2a2 2 0 0 1-2-1.8L4 8Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M8 8V6.5a4 4 0 0 1 8 0V8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlansIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 4h10a2 2 0 0 1 2 2v13.2a.8.8 0 0 1-1.3.6L12 16.2l-5.7 3.6A.8.8 0 0 1 5 19.2V6a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9 9h6M9 12h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

type NavItem = {
  id: string;
  href: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
  match: (path: string) => boolean;
  primary?: boolean;
};

export function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount, subtotal } = useCart();
  const { customer } = useCustomer();
  const { t } = useLocale();

  // Hide on admin routes if proxy/layout ever mounts this there.
  if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
    return null;
  }

  const showCartCheckout = pathname.startsWith("/cart") && itemCount > 0;

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--cart-cta-h",
      showCartCheckout ? "4.25rem" : "0rem",
    );
    return () => {
      document.documentElement.style.setProperty("--cart-cta-h", "0rem");
    };
  }, [showCartCheckout]);

  const links: NavItem[] = [
    {
      id: "home",
      href: "/",
      label: t("home"),
      icon: HomeIcon,
      match: (path) => path === "/",
    },
    {
      id: "shop",
      href: "/shop#devices",
      label: t("shop"),
      icon: ShopIcon,
      match: (path) =>
        path.startsWith("/shop") ||
        path.startsWith("/category") ||
        path.startsWith("/product"),
    },
    {
      id: "plans",
      href: "/installments",
      label: "Plans",
      icon: PlansIcon,
      match: (path) => path.startsWith("/installments"),
      primary: true,
    },
    {
      id: "account",
      href: customer ? "/account" : "/account/login",
      label: customer ? "Account" : "Sign in",
      icon: UserIcon,
      match: (path) => path.startsWith("/account"),
    },
    {
      id: "cart",
      href: "/cart",
      label: t("cart"),
      icon: CartIcon,
      match: (path) => path.startsWith("/cart") || path.startsWith("/checkout"),
    },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/10 to-transparent" />

      <div className="relative bg-surface/95 shadow-[0_-8px_30px_rgba(6,25,45,0.12)] backdrop-blur-xl">
        {/* Checkout CTA sits ABOVE the bottom nav icons on cart */}
        {showCartCheckout ? (
          <div className="border-t border-border/80 px-3 pt-2.5">
            <div className="mx-auto flex max-w-lg items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  {t("total")} · {itemCount} item{itemCount === 1 ? "" : "s"}
                </p>
                <p className="truncate text-base font-bold tabular-nums text-brand">
                  {formatPrice(subtotal)}
                </p>
              </div>
              <Link
                href="/checkout"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,90,160,0.28)] transition active:scale-[0.98] hover:bg-accent-hover"
              >
                {t("proceedCheckout")}
              </Link>
            </div>
          </div>
        ) : null}

        <div
          className={cn(
            "px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))]",
            showCartCheckout ? "border-t border-border/60 pt-1.5" : "border-t border-border/80 pt-1.5",
          )}
        >
          <ul className="mx-auto grid max-w-lg grid-cols-5 items-end gap-0.5">
            {links.map((link) => {
              const active = link.match(pathname);
              const Icon = link.icon;
              const itemKey = link.href.split("#")[0];

              if (link.primary) {
                return (
                  <li key={itemKey} className="relative flex justify-center">
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex w-full flex-col items-center",
                        showCartCheckout ? "-mt-1" : "-mt-5",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-12 w-12 items-center justify-center rounded-full text-white shadow-[0_10px_22px_rgba(198,40,40,0.35)] transition active:scale-95",
                          active
                            ? "bg-[#b71c1c] ring-4 ring-[#fdecea]"
                            : "bg-[#c62828] hover:bg-[#b71c1c]",
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span
                        className={cn(
                          "mt-1 text-[10px] font-semibold tracking-wide",
                          active ? "text-[#c62828]" : "text-muted",
                        )}
                      >
                        {link.label}
                      </span>
                    </Link>
                  </li>
                );
              }

              const isAccount = link.id === "account";

            return (
                <li key={itemKey}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex min-h-[3.35rem] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-semibold transition active:scale-95",
                      active
                        ? "bg-brand-soft text-accent"
                        : "text-muted hover:bg-brand-soft/70 hover:text-brand-deep",
                    )}
                  >
                    <span className="relative inline-flex h-6 w-6 items-center justify-center">
                      {isAccount ? (
                        <AccountAvatar
                          name={customer?.name}
                          avatarUrl={customer?.avatarUrl}
                          size="sm"
                        />
                      ) : (
                        <Icon className={cn("h-5 w-5", active && "scale-105")} />
                      )}
                      {link.href === "/cart" && itemCount > 0 ? (
                        <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c62828] px-1 text-[9px] font-bold leading-none text-white ring-2 ring-surface">
                          {itemCount > 99 ? "99+" : itemCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="max-w-full truncate px-0.5 leading-none">
                      {isAccount && customer
                        ? customer.name.split(" ")[0]
                        : link.label}
                    </span>
                    {active ? (
                      <span className="absolute inset-x-5 bottom-0.5 h-0.5 rounded-full bg-accent" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
