"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { mediaImageProps } from "@/lib/image";
import { cn } from "@/lib/utils";

type ImageLightboxProps = {
  images: string[];
  alt: string;
  startIndex?: number;
  open: boolean;
  onClose: () => void;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

export function ImageLightbox({
  images,
  alt,
  startIndex = 0,
  open,
  onClose,
}: ImageLightboxProps) {
  const [index, setIndex] = useState(startIndex);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragging = useRef(false);
  const lastPoint = useRef({ x: 0, y: 0 });
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null);

  const total = images.length;
  const src = images[index] ?? images[0];

  const resetView = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!open) return;
    setIndex(Math.min(Math.max(startIndex, 0), Math.max(total - 1, 0)));
    resetView();
  }, [open, startIndex, total, resetView]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") {
        setIndex((current) => (current + 1) % total);
        resetView();
      }
      if (event.key === "ArrowLeft") {
        setIndex((current) => (current - 1 + total) % total);
        resetView();
      }
      if (event.key === "+" || event.key === "=") {
        setZoom((value) => Math.min(MAX_ZOOM, Number((value + 0.25).toFixed(2))));
      }
      if (event.key === "-" || event.key === "_") {
        setZoom((value) => {
          const next = Math.max(MIN_ZOOM, Number((value - 0.25).toFixed(2)));
          if (next === 1) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, total, resetView]);

  if (!open || !src) return null;

  function go(delta: number) {
    setIndex((current) => (current + delta + total) % total);
    resetView();
  }

  function changeZoom(next: number) {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(next.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) setOffset({ x: 0, y: 0 });
  }

  function onWheel(event: ReactWheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -0.2 : 0.2;
    changeZoom(zoom + direction);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (zoom <= 1) return;
    dragging.current = true;
    lastPoint.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging.current || zoom <= 1) return;
    const dx = event.clientX - lastPoint.current.x;
    const dy = event.clientY - lastPoint.current.y;
    lastPoint.current = { x: event.clientX, y: event.clientY };
    setOffset((current) => ({ x: current.x + dx, y: current.y + dy }));
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    dragging.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  }

  function onTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2) {
      const [a, b] = [event.touches[0], event.touches[1]];
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pinchStart.current = { distance, zoom };
    }
  }

  function onTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2 && pinchStart.current) {
      const [a, b] = [event.touches[0], event.touches[1]];
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const ratio = distance / pinchStart.current.distance;
      changeZoom(pinchStart.current.zoom * ratio);
    }
  }

  function onTouchEnd() {
    pinchStart.current = null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/92 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={`Fullscreen image viewer for ${alt}`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{alt}</p>
          <p className="text-xs text-white/70">
            {index + 1} / {total} · pinch or scroll to zoom · drag to move
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => changeZoom(zoom - 0.25)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg font-bold hover:bg-white/20"
            aria-label="Zoom out"
          >
            −
          </button>
          <span className="min-w-12 text-center text-xs font-semibold tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => changeZoom(zoom + 0.25)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg font-bold hover:bg-white/20"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            onClick={resetView}
            className="hidden rounded-full bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20 sm:inline-flex"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-bold text-brand-deep hover:bg-white/90"
            aria-label="Close fullscreen"
          >
            ×
          </button>
        </div>
      </div>

      <div
        className={cn(
          "relative min-h-0 flex-1 touch-none overflow-hidden",
          zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in",
        )}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onDoubleClick={() => changeZoom(zoom > 1 ? 1 : 2)}
      >
        <div
          className="absolute inset-0 flex items-center justify-center transition-transform duration-75"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
        >
          <div className="relative h-[min(82vh,900px)] w-[min(92vw,900px)]">
            <Image
              {...mediaImageProps(src)}
              alt={`${alt} — image ${index + 1}`}
              fill
              priority
              sizes="100vw"
              className="object-contain select-none"
              draggable={false}
            />
          </div>
        </div>

        {total > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-xl font-bold backdrop-blur-sm hover:bg-white/25"
              aria-label="Previous image"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-xl font-bold backdrop-blur-sm hover:bg-white/25"
              aria-label="Next image"
            >
              ›
            </button>
          </>
        ) : null}
      </div>

      {total > 1 ? (
        <div className="flex gap-2 overflow-x-auto px-4 py-3 scrollbar-none sm:justify-center">
          {images.map((image, thumbIndex) => (
            <button
              key={`${image}-${thumbIndex}`}
              type="button"
              onClick={() => {
                setIndex(thumbIndex);
                resetView();
              }}
              className={cn(
                "relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2",
                thumbIndex === index ? "border-white" : "border-transparent opacity-70",
              )}
              aria-label={`Go to image ${thumbIndex + 1}`}
            >
              <Image
                {...mediaImageProps(image)}
                alt=""
                fill
                sizes="56px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
