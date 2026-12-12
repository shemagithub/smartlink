"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageLightbox } from "@/components/ImageLightbox";
import { mediaImageProps } from "@/lib/image";
import { cn } from "@/lib/utils";

type ProductGalleryProps = {
  images: string[];
  name: string;
  badge?: string;
};

export function ProductGallery({ images, name, badge }: ProductGalleryProps) {
  const gallery = images.length > 0 ? images : [];
  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const current = gallery[active] ?? gallery[0];

  if (!current) return null;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="order-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none sm:order-1 sm:w-20 sm:flex-col sm:overflow-visible sm:pb-0">
          {gallery.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1} of ${name}`}
              aria-current={active === index}
              className={cn(
                "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#eef1f7] transition sm:h-20 sm:w-20",
                active === index
                  ? "border-accent shadow-sm"
                  : "border-transparent hover:border-border",
              )}
            >
              <Image
                {...mediaImageProps(image)}
                alt={`${name} view ${index + 1}`}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="relative order-1 aspect-square w-full overflow-hidden rounded-3xl border border-border bg-[#eef1f7] text-left sm:order-2 sm:flex-1"
          aria-label={`Open fullscreen view of ${name}`}
        >
          <Image
            {...mediaImageProps(current)}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover transition duration-300"
          />
          {badge ? (
            <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              {badge}
            </span>
          ) : null}
          <div className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white">
            Tap to zoom
          </div>
          <div className="absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white">
            {active + 1} / {gallery.length}
          </div>
          <span className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-brand-deep shadow-sm">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 4H5v4M15 4h4v4M9 20H5v-4M15 20h4v-4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      </div>

      <ImageLightbox
        images={gallery}
        alt={name}
        startIndex={active}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
