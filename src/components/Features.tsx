import Link from "next/link";
import {
  ReturnIcon,
  ShieldIcon,
  SupportIcon,
  TruckIcon,
} from "@/components/Icons";

export function Features({
  location,
  hours,
}: {
  location?: string;
  hours?: string;
}) {
  const features = [
    {
      title: "Installments & top-up",
      description: "Pay weekly/monthly or trade in your iPhone for a newer one.",
      icon: SupportIcon,
      href: "/installments",
    },
    {
      title: "Local & international delivery",
      description: "Same-day / next-day options in Kigali",
      icon: TruckIcon,
    },
    {
      title: "Secure Payments",
      description: "XentriPay MoMo and card checkout in RWF.",
      icon: ShieldIcon,
    },
    {
      title: "Easy support in Kigali",
      description: location
        ? `Visit our store in ${location}${hours ? ` · ${hours}` : ""}.`
        : "Visit our store for local support and returns.",
      icon: ReturnIcon,
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8" aria-label="Store benefits">
      <div className="grid grid-cols-1 gap-3 rounded-2xl bg-surface p-3 shadow-[0_8px_24px_rgba(17,17,17,0.04)] min-[420px]:grid-cols-2 sm:gap-5 sm:p-5 lg:grid-cols-4 lg:gap-6 lg:px-8 lg:py-6">
        {features.map((feature) => {
          const content = (
            <>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent sm:h-10 sm:w-10">
                <feature.icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-0.5 text-xs leading-snug text-muted sm:text-sm">
                  {feature.description}
                </p>
              </div>
            </>
          );

          if ("href" in feature && feature.href) {
            return (
              <Link
                key={feature.title}
                href={feature.href}
                className="flex items-start gap-2.5 rounded-xl transition hover:bg-brand-soft/60 sm:gap-3"
              >
                {content}
              </Link>
            );
          }

          return (
            <div key={feature.title} className="flex items-start gap-2.5 sm:gap-3">
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}
