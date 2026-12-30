'use client';

import { useEffect, useState } from 'react';
import { Expand, X } from 'lucide-react';
import { SafeImage } from '@/components/website/shared/SafeImage';
import { SectionHeading } from '@/components/website/shared/SectionHeading';
import type { GalleryItem } from '@/types';

interface GallerySectionProps {
  items: GalleryItem[];
  eyebrow?: string;
  title?: string;
  description?: string;
}

export function GallerySection({
  items,
  eyebrow = 'Training & Equipment',
  title = 'Inside the Mobile Repairing Workbench',
  description = 'Explore representative workstations, stereo microscopes, soldering tools, and diagnostic equipment used in mobile repairing training.',
}: GallerySectionProps) {
  const visible = items
    .filter((item) => item.enabled && item.url?.trim())
    .sort((a, b) => a.order - b.order)
    .slice(0, 6);

  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  useEffect(() => {
    if (!activeItem) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeItem]);

  if (visible.length === 0) return null;

  return (
    <section className="site-section bg-[#F5F7FA] border-y border-slate-200">
      <div className="site-container">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-12">
          {visible.map((item, idx) => {
            // Balanced asymmetric layout on desktop
            const spanClass =
              visible.length >= 4 && idx === 0
                ? 'col-span-2 lg:col-span-7 lg:row-span-2 aspect-video lg:aspect-auto lg:min-h-[380px]'
                : visible.length >= 4 && idx === 1
                  ? 'col-span-2 sm:col-span-1 lg:col-span-5 aspect-video'
                  : visible.length >= 4 && idx === 2
                    ? 'col-span-2 sm:col-span-1 lg:col-span-5 aspect-video'
                    : 'col-span-1 lg:col-span-4 aspect-[4/3]';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveItem(item)}
                className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 ${spanClass}`}
                aria-label={`Preview image: ${item.caption || item.altText}`}
              >
                <SafeImage
                  src={item.url}
                  alt={item.altText || item.caption}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/75 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-95" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 sm:p-4">
                  {item.caption ? (
                    <span className="line-clamp-2 text-xs font-medium text-white sm:text-sm">
                      {item.caption}
                    </span>
                  ) : null}
                  <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-xs sm:inline-flex">
                    <Expand className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-[#64748B]">
          Note: Representative mobile repairing images are shown until updated with institute-specific photographs via Admin Website Content.
        </p>
      </div>

      {/* Accessible Lightbox */}
      {activeItem ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/90 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.caption || activeItem.altText}
          onClick={() => setActiveItem(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-[#0B1220] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveItem(null)}
              aria-label="Close image preview"
              className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B1220]/80 text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="relative aspect-video w-full bg-slate-950">
              <SafeImage
                src={activeItem.url}
                alt={activeItem.altText || activeItem.caption}
                fill
                className="object-contain"
              />
            </div>
            {activeItem.caption ? (
              <div className="border-t border-slate-800 px-5 py-3.5 text-sm text-slate-200">
                {activeItem.caption}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
