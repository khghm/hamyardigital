"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";

export type HeroFeaturedItem = {
  id: string;
  slug: string;
  title: string;
  metaLabel: string;
  industryName: string;
  image: {
    mediaId: string;
    alt: string;
    width: number | null;
    height: number | null;
  };
};

const ROTATE_MS = 6000;

export function HeroFeatured({ items }: { items: HeroFeaturedItem[] }) {
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, count]);

  if (count === 0) return null;

  const go = (next: number) => setIndex(((next % count) + count) % count);

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label="پروژه‌های منتخب همیار"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPaused(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setPaused(false);
      }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 pt-3.5 text-[0.7rem] text-muted md:px-5 md:pt-5">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-signal" aria-hidden="true" />
          {items[index].metaLabel}
        </span>
        <span className="font-mono tracking-wider" dir="ltr" aria-hidden="true">
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </span>
      </div>

      {/* The composition is shown at its natural ratio, edge to edge, so nothing is cropped. */}
      <div className="relative mt-3 overflow-hidden border-y border-ink/10 bg-ink">
        <div className="grid">
          {items.map((item, i) => {
            const isActive = i === index;
            return (
              <div
                key={item.id}
                className={`col-start-1 row-start-1 transition-all duration-700 ease-out ${
                  isActive ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-3 opacity-0"
                }`}
                aria-hidden={!isActive}
              >
                <Link
                  href={`/portfolio/${item.slug}`}
                  tabIndex={isActive ? undefined : -1}
                  className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
                >
                  <MediaImage
                    mediaId={item.image.mediaId}
                    alt={item.image.alt}
                    width={item.image.width}
                    height={item.image.height}
                    priority={i === 0}
                    className="block h-auto w-full transition-transform duration-700 group-hover:scale-[1.02]"
                    sizes="(max-width: 1023px) 100vw, 50vw"
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      <div className="px-3.5 pb-3.5 md:px-5 md:pb-5">
        {count > 1 && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-1" role="group" aria-label="پروژه‌های منتخب">
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`نمایش پروژه ${item.title}`}
                  aria-current={i === index ? "true" : undefined}
                  title={item.title}
                  className="group grid h-8 min-w-6 place-items-center px-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-signal"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      i === index ? "w-8 bg-signal" : "w-3 bg-ink/15 group-hover:bg-ink/35"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label="پروژه منتخب قبلی"
                className="grid size-8 place-items-center rounded-full border border-line bg-cream text-ink-3 transition-colors hover:border-ink hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label="پروژه منتخب بعدی"
                className="grid size-8 place-items-center rounded-full border border-line bg-cream text-ink-3 transition-colors hover:border-ink hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid" aria-live={paused ? "polite" : "off"}>
          {items.map((item, i) => {
            const isActive = i === index;
            return (
              <div
                key={item.id}
                className={`col-start-1 row-start-1 flex flex-wrap items-end justify-between gap-3 ${
                  isActive ? "hero-caption-enter" : "invisible"
                }`}
                aria-hidden={!isActive}
              >
                <div>
                  <p className="font-display text-lg font-bold leading-snug">{item.title}</p>
                  <p className="mt-1 text-xs text-muted">{item.industryName}</p>
                </div>
                <Link
                  href={`/portfolio/${item.slug}`}
                  tabIndex={isActive ? undefined : -1}
                  className="link-underline text-xs font-semibold"
                >
                  مطالعه پروژه
                  <ArrowUpLeft className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
