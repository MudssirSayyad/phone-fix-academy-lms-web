'use client';

import { useState } from 'react';
import { isSafeAssetUrl } from '@/lib/security';

const DEFAULT_FALLBACK = '/images/website/placeholders/fallback-course.jpg';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
  fallbackSrc?: string;
}

/**
 * Responsive image wrapper with safe URL validation, layout-shift safety,
 * lazy loading by default (priority for hero only), and fallback handling.
 */
export function SafeImage({
  src,
  alt,
  className,
  fill = false,
  width,
  height,
  priority = false,
  fallbackSrc = DEFAULT_FALLBACK,
}: SafeImageProps) {
  const safeInitial = isSafeAssetUrl(src) ? src!.trim() : fallbackSrc;
  const [imgSrc, setImgSrc] = useState(safeInitial);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding={priority ? 'sync' : 'async'}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
      className={
        fill
          ? `absolute inset-0 h-full w-full ${className ?? 'object-cover'}`
          : className
      }
    />
  );
}
