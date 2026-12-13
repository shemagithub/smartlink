import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/data/products";
import type { StoreCompany } from "@backend/lib/mappers";
import { NewsletterSubscribe } from "@/components/NewsletterSubscribe";
import { SocialLinks } from "@/components/SocialLinks";

export function Footer({
  company,
  categories,
  telLinks,
}: {
  company: StoreCompany;
  categories: Category[];
  telLinks: string[];
}) {
  return (
    <footer className="mt-auto border-t border-border bg-brand-deep text-white md:pb-0">
      <div className="sl-width py-8 sm:py-10 lg:py-12">
        {/* Brand stays full-width; other blocks use 2 columns on phones */}
        <div className="border-b border-white/10 pb-8 sm:pb-10">
          <div className="mb-6 sm:mb-8 lg:mb-0">
            <Link href="/" className="inline-flex">
              <Image
                src={company.logoUrl || "/smartlink-logo.png"}
                alt={`${company.name} Logo`}
                width={526}
                height={401}
                className="h-12 w-auto object-contain brightness-0 invert sm:h-14"
                unoptimized={
                  Boolean(
                    company.logoUrl?.startsWith("/uploads/") ||
                      company.logoUrl?.startsWith("http://") ||
                      company.logoUrl?.startsWith("https://"),
                  )
                }
              />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70 sm:mt-4">
              {company.footerAbout}
            </p>
            <SocialLinks
              whatsappUrl={company.whatsappUrl}
              instagramUrl={company.instagramUrl}
              className="mt-4 sm:mt-5"
              tone="dark"
            />
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm sm:mt-5">
              {company.services.map((service) => (
                <Link
                  key={service}
                  href="/shop"
                  className="text-white/80 underline-offset-4 hover:text-white hover:underline"
                >
                  {service}
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-8 sm:gap-y-8 lg:grid-cols-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-wide text-white">Visit the shop</h2>
              <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-white/70 sm:mt-4 sm:space-y-2">
                <p>{company.location}</p>
                <p className="break-words">{company.addressLine}</p>
                <p>{company.hours}</p>
              </div>
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-wide text-white">Call or WhatsApp</h2>
              <div className="mt-3 space-y-1.5 text-sm sm:mt-4 sm:space-y-2">
                <a
                  href={telLinks[0]}
                  className="block break-all font-medium text-white hover:underline"
                >
                  {company.phones[0]}
                </a>
                <a
                  href={telLinks[1]}
                  className="block break-all font-medium text-white hover:underline"
                >
                  {company.phones[1]}
                </a>
                {company.whatsappUrl ? (
                  <a
                    href={company.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex text-white/80 underline-offset-4 hover:text-white hover:underline sm:mt-3"
                  >
                    Chat on WhatsApp
                  </a>
                ) : null}
                {company.instagramUrl ? (
                  <a
                    href={company.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-white/80 underline-offset-4 hover:text-white hover:underline"
                  >
                    Follow on Instagram
                  </a>
                ) : null}
              </div>
            </div>

            <div className="col-span-2 min-w-0 sm:col-span-2 lg:col-span-1">
              <h2 className="text-sm font-semibold tracking-wide text-white">Shop by category</h2>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-white/70 sm:mt-4 lg:grid-cols-1">
                {categories.map((category) => (
                  <li key={category.slug} className="min-w-0">
                    <Link
                      href={`/category/${category.slug}`}
                      className="hover:text-white hover:underline"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="grid gap-5 border-b border-white/10 py-7 sm:gap-6 sm:py-8 lg:grid-cols-[1fr_1.1fr] lg:items-end">
          <div>
            <h2 className="text-base font-semibold text-white">Get deal alerts</h2>
            <p className="mt-1 text-sm text-white/65">
              New phones, laptops, and accessory offers — sent to your email.
            </p>
          </div>
          <Suspense
            fallback={
              <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-[1fr_auto]">
                <div className="h-12 rounded-xl border border-white/20 bg-white/5 min-[380px]:rounded-none" />
                <div className="h-12 rounded-xl bg-white/80 min-[380px]:rounded-none" />
              </div>
            }
          >
            <NewsletterSubscribe />
          </Suspense>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-6 text-sm text-white/55 min-[420px]:grid-cols-2 min-[420px]:items-center">
          <p>
            © 2026 {company.name}. {company.city}, {company.country}.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2 min-[420px]:justify-end">
            <Link href="/track" className="hover:text-white">
              Track order
            </Link>
            <Link href="/shop" className="hover:text-white">
              Shop devices
            </Link>
            <Link href="/installments" className="hover:text-white">
              iPhone installments
            </Link>
            <Link href="/category/smartphones" className="hover:text-white">
              Smartphones
            </Link>
            <Link href="/category/laptops" className="hover:text-white">
              Laptops
            </Link>
            <a href={telLinks[0]} className="hover:text-white">
              Call support
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
