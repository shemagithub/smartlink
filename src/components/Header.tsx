"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountAvatar } from "@/components/AccountAvatar";
import { useCart } from "@/components/CartProvider";
import { useCustomer } from "@/components/CustomerProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SearchBar } from "@/components/SearchBar";
import { SocialLinks } from "@/components/SocialLinks";
import {
  AccessoriesIcon,
  CartIcon,
  CloseIcon,
  HeadphonesIcon,
  HeartIcon,
  LaptopIcon,
  MenuIcon,
  PhoneIcon,
  SearchIcon,
  WatchIcon,
} from "@/components/Icons";
import type { Category } from "@/data/products";
import type { StoreCompany } from "@backend/lib/mappers";
import { cn } from "@/lib/utils";

const categoryIcons = {
  phone: PhoneIcon,
  laptop: LaptopIcon,
  watch: WatchIcon,
  headphones: HeadphonesIcon,
  accessories: AccessoriesIcon,
} as const;

export function Header({
  company,
  categories,
  telLinks,
}: {
  company: StoreCompany;
  categories: Category[];
  telLinks: string[];
}) {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { customer, loading: accountLoading } = useCustomer();
  const { t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const companyTelLinks = telLinks;
  const accountHref = customer ? "/account" : "/account/login";

  const navLinks = [
    { href: "/", label: t("home"), key: "home" },
    { href: "/shop#devices", label: t("today"), key: "deals" },
    { href: "/shop#devices", label: t("shop"), key: "shop" },
    { href: "/installments", label: "Installments", key: "installments" },
    { href: "/cart", label: t("cart"), key: "cart" },
    { href: "/checkout", label: t("checkout"), key: "checkout" },
    {
      href: accountHref,
      label: customer ? customer.name.split(" ")[0] : "Account",
      key: "account",
    },
  ];

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !searchOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    const locked = menuOpen;
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  function openMenu() {
    setSearchOpen(false);
    setMenuOpen(true);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function toggleSearch() {
    setMenuOpen(false);
    setSearchOpen((value) => !value);
  }

  return (
    <>
      <header className="sticky top-0 z-50 bg-surface/95 shadow-[0_1px_0_rgba(0,0,0,0.06)] backdrop-blur-md">
        <div className="sl-width flex items-center gap-1.5 py-2 sm:gap-5 sm:py-3">
          <Link href="/" className="shrink-0" aria-label={`${company.name} home`}>
            <Image
              src={company.logoUrl || "/smartlink-logo.png"}
              alt={`${company.name} Logo`}
              width={526}
              height={401}
              className="h-9 w-auto object-contain sm:h-11 md:h-12"
              priority
              unoptimized={
                Boolean(
                  company.logoUrl?.startsWith("/uploads/") ||
                    company.logoUrl?.startsWith("http://") ||
                    company.logoUrl?.startsWith("https://"),
                )
              }
            />
          </Link>

          <div className="mx-auto hidden w-full max-w-xl flex-1 md:block">
            <SearchBar />
          </div>

          <nav className="ml-auto hidden items-center gap-4 lg:flex" aria-label="Primary">
            {navLinks
              .filter((link) => ["home", "shop", "installments"].includes(link.key))
              .map((link) => {
                const active =
                  link.key === "home"
                    ? pathname === "/"
                    : link.key === "installments"
                      ? pathname.startsWith("/installments")
                      : pathname.startsWith("/shop") || pathname.startsWith("/category");
                const isInstallments = link.key === "installments";
                return (
                  <Link
                    key={link.key}
                    href={link.href}
                    className={cn(
                      "relative pb-1 text-sm font-medium transition",
                      isInstallments
                        ? active
                          ? "rounded-full bg-[#c62828] px-3 py-1.5 text-white"
                          : "rounded-full bg-[#fdecea] px-3 py-1.5 font-semibold text-[#c62828] hover:bg-[#f8d7d4]"
                        : active
                          ? "text-foreground"
                          : "text-muted hover:text-foreground",
                    )}
                  >
                    {isInstallments ? "Pay in installments" : link.label}
                    {active && !isInstallments ? (
                      <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-accent" />
                    ) : null}
                  </Link>
                );
              })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:ml-0 sm:gap-2">
            <button
              type="button"
              onClick={toggleSearch}
              className={cn(
                "inline-flex h-11 w-11 items-center justify-center rounded-full transition md:hidden",
                searchOpen
                  ? "bg-accent text-white"
                  : "text-foreground active:bg-brand-soft",
              )}
              aria-expanded={searchOpen}
              aria-controls="mobile-search-panel"
              aria-label={searchOpen ? t("closeMenu") : t("search")}
            >
              {searchOpen ? <CloseIcon className="h-5 w-5" /> : <SearchIcon />}
            </button>
            <Link
              href={accountHref}
              className={cn(
                "relative inline-flex h-11 items-center justify-center rounded-full text-foreground transition active:bg-brand-soft",
                customer ? "gap-1.5 px-1.5 sm:px-2.5" : "w-11",
              )}
              aria-label={customer ? `Account, ${customer.name}` : "Sign in"}
            >
              <AccountAvatar
                name={customer?.name}
                avatarUrl={customer?.avatarUrl}
                size="md"
              />
              {customer && !accountLoading ? (
                <span className="hidden max-w-[5.5rem] truncate text-xs font-semibold sm:inline">
                  {customer.name.split(" ")[0]}
                </span>
              ) : null}
            </Link>
            <Link
              href="/cart"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition active:bg-brand-soft"
              aria-label={`${t("cart")}, ${itemCount}`}
            >
              <CartIcon className="h-5 w-5" />
              {itemCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              ) : null}
            </Link>
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border text-foreground lg:hidden"
              onClick={() => (menuOpen ? closeMenu() : openMenu())}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t("closeMenu") : t("menu")}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        <div
          id="mobile-search-panel"
          className={cn(
            "overflow-hidden border-t border-border/80 bg-surface transition-all duration-300 ease-out md:hidden",
            searchOpen ? "max-h-28 opacity-100" : "max-h-0 border-t-0 opacity-0",
          )}
        >
          <div className="px-3 py-3">
            {searchOpen ? (
              <SearchBar
                autoFocus
                showButton
                size="lg"
                onSubmitSuccess={() => setSearchOpen(false)}
              />
            ) : null}
          </div>
        </div>

        <div className="border-t border-border/80">
          <div className="sl-width flex items-center justify-between gap-3 py-2">
            <div className="-mx-1 flex flex-1 items-center gap-1.5 overflow-x-auto px-1 scrollbar-none">
              {categories.map((category) => {
                const Icon = categoryIcons[category.icon as keyof typeof categoryIcons];
                const href = `/category/${category.slug}`;
                const active = pathname === href;
                return (
                  <Link
                    key={category.slug}
                    href={href}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition active:scale-95 sm:text-sm",
                      active
                        ? "bg-accent text-white"
                        : "bg-brand-soft text-foreground/80 hover:bg-accent/10 hover:text-accent",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    {category.shortName}
                  </Link>
                );
              })}
              <Link
                href="/installments"
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold sm:text-sm",
                  pathname.startsWith("/installments")
                    ? "bg-[#c62828] text-white"
                    : "bg-[#fdecea] text-[#c62828]",
                )}
              >
                Installments
              </Link>
              <Link
                href="/installments#top-up"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-soft px-3 py-2 text-xs font-semibold text-brand sm:text-sm"
              >
                Top-up
              </Link>
              <Link
                href="/shop"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent/10 px-3 py-2 text-xs font-semibold text-accent sm:text-sm"
              >
                {t("sale")}
              </Link>
            </div>

            <div className="hidden shrink-0 items-center gap-3 md:flex">
              <Link
                href="/shop"
                className="rounded-full p-1.5 text-muted transition hover:bg-brand-soft hover:text-accent"
                aria-label={t("wishlist")}
              >
                <HeartIcon className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-black/45"
            aria-label={t("closeMenu")}
            onClick={closeMenu}
          />

          <div
            id="mobile-menu"
            className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <p className="text-sm font-bold text-brand-deep">{company.shortName}</p>
                <p className="text-xs text-muted">{t("menu")}</p>
              </div>
              <button
                type="button"
                onClick={closeMenu}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border"
                aria-label={t("closeMenu")}
              >
                <CloseIcon />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 pb-28">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {t("home")}
              </p>
              <div className="mb-4 flex flex-col gap-1">
                {navLinks.map((link) => {
                  const active =
                    link.key === "home"
                      ? pathname === "/"
                      : link.key === "account"
                        ? pathname.startsWith("/account")
                        : pathname === link.href || pathname.startsWith(`${link.href}/`);
                  const isInstallments = link.key === "installments";
                  return (
                    <Link
                      key={`${link.key}-mobile`}
                      href={link.href}
                      onClick={closeMenu}
                      className={cn(
                        "rounded-2xl px-4 py-3.5 text-base font-medium transition",
                        isInstallments
                          ? active
                            ? "bg-[#c62828] text-white"
                            : "bg-[#fdecea] text-[#c62828]"
                          : active
                            ? "bg-accent text-white"
                            : "text-foreground active:bg-brand-soft",
                      )}
                    >
                      {isInstallments
                        ? "Pay in installments"
                        : link.key === "account"
                          ? customer
                            ? `Account · ${customer.name.split(" ")[0]}`
                            : "Sign in / Create account"
                          : link.label}
                      {link.key === "cart" && itemCount > 0 ? ` (${itemCount})` : ""}
                    </Link>
                  );
                })}
                <Link
                  href="/installments#top-up"
                  onClick={closeMenu}
                  className="rounded-2xl bg-brand-soft px-4 py-3.5 text-base font-medium text-brand transition active:opacity-90"
                >
                  Top-up your iPhone
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    setSearchOpen(true);
                  }}
                  className="rounded-2xl px-4 py-3.5 text-left text-base font-medium text-foreground active:bg-brand-soft"
                >
                  {t("search")}
                </button>
              </div>

              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Categories
              </p>
              <div className="mb-4 flex flex-col gap-1">
                {categories.map((category) => {
                  const Icon = categoryIcons[category.icon as keyof typeof categoryIcons];
                  const href = `/category/${category.slug}`;
                  const active = pathname === href;
                  return (
                    <Link
                      key={category.slug}
                      href={href}
                      onClick={closeMenu}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base transition",
                        active
                          ? "bg-accent text-white"
                          : "text-foreground active:bg-brand-soft",
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      {category.name}
                    </Link>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-border p-4">
                <p className="text-sm font-semibold text-brand-deep">{t("help")}</p>
                <a
                  href={companyTelLinks[0]}
                  className="mt-2 block text-sm font-medium text-brand"
                >
                  {company.phones[0]}
                </a>
                <a
                  href={companyTelLinks[1]}
                  className="mt-1 block text-sm font-medium text-brand"
                >
                  {company.phones[1]}
                </a>
                <div className="mt-3">
                  <SocialLinks
                    whatsappUrl={company.whatsappUrl}
                    instagramUrl={company.instagramUrl}
                    tone="light"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
