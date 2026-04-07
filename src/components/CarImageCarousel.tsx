"use client";

/* Native <img>: car listings use many CDNs; next/image rejects unknown hosts and can show nothing. */
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeGalleryUrls } from "@/lib/car-images";

type CarImageCarouselProps = {
  images: string[];
  imageAlt: string;
};

const SWIPE_MIN_PX = 48;

const CarImageCarousel = ({ images, imageAlt }: CarImageCarouselProps) => {
  const urls = useMemo(() => normalizeGalleryUrls(images), [images]);
  const n = urls.length;
  const maxIdx = n > 0 ? n - 1 : 0;
  const [idx, setIdx] = useState(0);
  const active = n === 0 ? 0 : Math.min(idx, maxIdx);

  const thumbStripRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerRef = useRef<{ x: number; pointerId: number } | null>(null);

  const go = useCallback(
    (delta: number) => {
      if (n <= 1) return;
      setIdx((prev) => {
        const cur = Math.min(prev, maxIdx);
        return (cur + delta + n) % n;
      });
    },
    [n, maxIdx]
  );

  useEffect(() => {
    if (n <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n, go]);

  useEffect(() => {
    if (n <= 1) return;
    const strip = thumbStripRef.current;
    if (!strip) return;
    const btn = strip.querySelector(`button:nth-child(${active + 1})`);
    btn?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active, n]);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.targetTouches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || n <= 1) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.15) return;
    if (dx > 0) go(-1);
    else go(1);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerRef.current = { x: e.clientX, pointerId: e.pointerId };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const start = pointerRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    pointerRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (n <= 1) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < SWIPE_MIN_PX) return;
    if (dx > 0) go(-1);
    else go(1);
  };

  const alt = imageAlt;

  if (n === 0) {
    return (
      <div
        id="car-photos"
        className="relative flex min-h-[min(56vw,420px)] w-full scroll-mt-20 items-center justify-center bg-[var(--accent)] sm:min-h-[360px]"
      >
        <svg
          className="h-24 w-24 text-[var(--muted)]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      </div>
    );
  }

  const current = urls[active]!;

  return (
    <div id="car-photos" className="scroll-mt-20 bg-[var(--accent)]">
      <div
        className="relative aspect-[16/9] min-h-[200px] w-full cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          pointerRef.current = null;
        }}
        role={n > 1 ? "region" : undefined}
        aria-roledescription={n > 1 ? "image carousel" : undefined}
        aria-label={n > 1 ? `${alt}, ${n} photos. Swipe or use arrows to browse.` : alt}
      >
        <img
          src={current}
          alt={alt}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
          decoding="async"
          fetchPriority={active === 0 ? "high" : "auto"}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />

        <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1">
          <div className="rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <span>
              {active + 1} / {n}
            </span>
          </div>
          {n > 1 && (
            <p className="max-w-[90vw] text-center text-[10px] font-medium uppercase tracking-wide text-white/90">
              Swipe · Arrows · Thumbnails
            </p>
          )}
        </div>

        {n > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/60"
              aria-label="Previous photo"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/60"
              aria-label="Next photo"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </>
        )}
      </div>

      {n > 1 && (
        <div
          ref={thumbStripRef}
          className="flex gap-2 overflow-x-auto p-3 sm:p-4 [scrollbar-width:thin]"
        >
          {urls.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setIdx(i)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-32 ${
                i === active
                  ? "ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--card)]"
                  : "ring-1 ring-black/10"
              }`}
              aria-label={`Photo ${i + 1}`}
              aria-current={i === active}
            >
              <img
                src={src}
                alt={`${alt}, photo ${i + 1}`}
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CarImageCarousel;
