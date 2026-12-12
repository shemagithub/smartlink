import Link from "next/link";
import type { Category } from "@/data/products";
import type { StoreCompany } from "@backend/lib/mappers";
import { INSTALLMENT_FAQS } from "@/lib/seo";

export function LocalAuthority({
  company,
  categories,
}: {
  company: StoreCompany;
  categories: Category[];
}) {
  return (
    <section
      className="border-t border-border bg-surface/60"
      aria-labelledby="local-seo-heading"
    >
      <div className="sl-width py-10 sm:py-12">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
            Kigali electronics store
          </p>
          <h2
            id="local-seo-heading"
            className="mt-2 text-2xl font-bold text-brand-deep sm:text-3xl"
          >
            Phones, laptops & accessories in {company.city}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            {company.name} is a trusted electronics shop in {company.location}. Buy{" "}
            {company.services.join(", ").toLowerCase()} online in RWF with Mobile Money,
            or visit us for installments, trade-in top-ups, and local support. We serve
            customers across Rwanda and East Africa with clear pricing and same-day /
            next-day delivery options in Kigali.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold text-brand-deep">Shop by topic</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              <li>
                <Link
                  href="/shop"
                  className="text-sm font-medium text-brand underline-offset-4 hover:underline"
                >
                  All devices in Kigali
                </Link>
              </li>
              <li>
                <Link
                  href="/installments"
                  className="text-sm font-medium text-brand underline-offset-4 hover:underline"
                >
                  iPhone installment plans Rwanda
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/category/${category.slug}`}
                    className="text-sm font-medium text-brand underline-offset-4 hover:underline"
                  >
                    {category.name} in {company.city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-brand-deep">Visit & contact</h3>
            <address className="mt-3 not-italic text-sm leading-relaxed text-muted">
              <p className="font-medium text-foreground">{company.name}</p>
              <p>{company.streetAddress}</p>
              <p>
                {company.district}, {company.city}, {company.country}
              </p>
              <p className="mt-2">{company.hours}</p>
              <p className="mt-2">
                <a href={`tel:${company.phones[0].replace(/\s+/g, "")}`} className="hover:text-brand">
                  {company.phones[0]}
                </a>
                {" · "}
                <a href={`tel:${company.phones[1].replace(/\s+/g, "")}`} className="hover:text-brand">
                  {company.phones[1]}
                </a>
              </p>
              <p>
                <a href={`mailto:${company.email}`} className="hover:text-brand">
                  {company.email}
                </a>
              </p>
            </address>
          </div>
        </div>

        <div className="mt-10">
          <h3 className="text-lg font-semibold text-brand-deep">
            Frequently asked questions
          </h3>
          <dl className="mt-4 space-y-4">
            {INSTALLMENT_FAQS.map((faq) => (
              <div key={faq.question} className="rounded-2xl border border-border bg-white p-4 sm:p-5">
                <dt className="text-sm font-semibold text-foreground sm:text-base">
                  {faq.question}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
