'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import {
  getPrivacyEnhancedYouTubeEmbedUrl,
  getSafeYouTubeId,
} from '@/lib/security';

interface YouTubeFacadeProps {
  videoUrl: string;
  title: string;
  thumbnailFallback?: string;
}

/**
 * Lazy-loaded privacy-enhanced YouTube embed.
 * Renders a static thumbnail & play button first so no iframe JS loads until clicked.
 */
export function YouTubeFacade({
  videoUrl,
  title,
  thumbnailFallback = '/images/website/about/about-classroom.jpg',
}: YouTubeFacadeProps) {
  const [activated, setActivated] = useState(false);
  const videoId = getSafeYouTubeId(videoUrl);
  const embedUrl = getPrivacyEnhancedYouTubeEmbedUrl(videoUrl);

  if (!videoId || !embedUrl) return null;

  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1220] shadow-sm">
      {activated ? (
        <iframe
          src={`${embedUrl}&autoplay=1`}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setActivated(true)}
          className="group relative flex h-full w-full cursor-pointer items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
          aria-label={`Play video: ${title}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailUrl}
            alt={title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = thumbnailFallback;
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-[#0B1220]/35 transition-colors group-hover:bg-[#0B1220]/25" />
          <span className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-xl transition-transform duration-200 group-hover:scale-110 sm:h-20 sm:w-20">
            <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
