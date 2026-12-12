import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { mediaImageProps } from "@/lib/image";

export type HeroContent = {
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  badge: string;
  trustText: string;
  trustLabels: string[];
  imageMain: string;
  imageLeft: string;
  imageWatch: string;
  imageEarbuds: string;
};

export function Hero(content: HeroContent) {
  const {
    eyebrow,
    titleLead,
    titleAccent,
    description,
    ctaLabel,
    ctaHref,
    secondaryCtaLabel,
    secondaryCtaHref,
    badge,
    trustText,
    trustLabels,
    imageMain,
    imageLeft,
    imageWatch,
    imageEarbuds,
  } = content;

  return (
    <section className="relative overflow-hidden bg-surface">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-7 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6 lg:px-8 lg:py-14">
        <div className="relative z-10 max-w-xl animate-fade-up">
          <p className="text-xs font-medium tracking-wide text-muted sm:text-sm">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold leading-[1.1] text-brand-deep sm:mt-3 sm:text-4xl md:text-5xl lg:text-[3.4rem]">
            {titleLead} <span className="text-accent">{titleAccent}</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:mt-4 sm:text-base md:text-lg">
            {description}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2.5 animate-fade-up-delay min-[380px]:grid-cols-2 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              href={ctaHref || "/shop"}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(6,25,45,0.28)] transition active:scale-[0.98] hover:bg-accent-hover"
            >
              {ctaLabel}
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href={secondaryCtaHref || "/shop"}
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#d8d8de] bg-white px-5 py-3 text-sm font-semibold text-foreground transition active:scale-[0.98] hover:border-foreground/30"
            >
              {secondaryCtaLabel}
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted animate-fade-up-delay-2 sm:mt-8 sm:gap-4 sm:text-sm">
            <div className="flex items-center gap-2">
              {trustLabels.map((label) => (
                <span
                  key={label}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#f0f0f3] text-[10px] font-bold text-foreground"
                >
                  {label}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-2 font-medium text-foreground/80">
              <span className="inline-block h-2 w-2 rounded-full bg-accent" />
              {trustText}
            </span>
          </div>
        </div>

        <div className="relative mx-auto aspect-[5/4] w-full max-w-md animate-fade-up-delay sm:aspect-auto sm:min-h-[320px] md:min-h-[420px] sm:max-w-xl lg:max-w-none">
          <div className="absolute right-[2%] top-[6%] h-[76%] w-[76%] rounded-full bg-accent sm:right-[4%] sm:top-[8%] sm:h-[78%] sm:w-[78%]" />
          <div className="absolute right-[8%] top-[12%] h-[64%] w-[64%] rounded-full bg-white/25 sm:right-[10%] sm:top-[14%] sm:h-[66%] sm:w-[66%]" />

          {badge ? (
            <div className="absolute left-[4%] top-[6%] z-20 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-accent shadow-md sm:left-[8%] sm:top-[10%] sm:px-4 sm:py-2 sm:text-xs">
              {badge}
            </div>
          ) : null}

          <div className="absolute left-[4%] top-[20%] z-10 h-[52%] w-[40%] overflow-hidden rounded-2xl bg-white shadow-xl sm:left-[6%] sm:top-[22%] sm:h-[58%] sm:w-[42%] sm:rounded-[1.6rem] motion-safe:animate-float">
            <Image
              {...mediaImageProps(imageLeft)}
              alt="Hero feature"
              fill
              sizes="(max-width: 640px) 40vw, 220px"
              className="object-cover"
              priority
            />
          </div>

          <div className="absolute right-[6%] top-[10%] z-20 h-[56%] w-[46%] overflow-hidden rounded-2xl bg-white shadow-2xl sm:right-[10%] sm:top-[12%] sm:h-[62%] sm:w-[48%] sm:rounded-[1.8rem] motion-safe:animate-drift">
            <Image
              {...mediaImageProps(imageMain)}
              alt="Hero main product"
              fill
              sizes="(max-width: 640px) 46vw, 280px"
              className="object-cover"
              priority
              fetchPriority="high"
            />
          </div>

          <div className="absolute bottom-[10%] left-[14%] z-30 h-20 w-20 overflow-hidden rounded-xl border-4 border-white bg-white shadow-xl sm:bottom-[12%] sm:left-[18%] sm:h-32 sm:w-32 sm:rounded-2xl">
            <Image
              {...mediaImageProps(imageWatch)}
              alt="Hero watch"
              fill
              sizes="(max-width: 640px) 80px, 128px"
              className="object-cover"
            />
          </div>

          <div className="absolute bottom-[6%] right-[12%] z-30 h-16 w-16 overflow-hidden rounded-xl border-4 border-white bg-white shadow-xl sm:bottom-[8%] sm:right-[18%] sm:h-28 sm:w-28 sm:rounded-2xl">
            <Image
              {...mediaImageProps(imageEarbuds)}
              alt="Hero earbuds"
              fill
              sizes="(max-width: 640px) 64px, 112px"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
