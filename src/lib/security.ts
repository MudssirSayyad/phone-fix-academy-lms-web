import { extractYouTubeId } from '@/lib/utils';

export function isSafeHttpUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Allows relative local paths (starting with `/` but not `//`) or valid http/https URLs.
 * Blocks `javascript:`, `data:`, `vbscript:`, etc.
 */
export function isSafeAssetUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

/**
 * Returns true only when Play Store URL points to a published app listing (`?id=...`).
 * Avoids showing misleading links to the generic Google Play home page.
 */
export function isPublishedPlayStoreUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('play.google.com') &&
      parsed.pathname.includes('/store/apps/details') &&
      Boolean(parsed.searchParams.get('id'))
    );
  } catch {
    return false;
  }
}

/**
 * Known demo/unrelated YouTube video IDs that should never appear in production.
 */
const BLOCKED_DEMO_YOUTUBE_IDS = new Set(['x0uinJvhNxI']);

export function getSafeYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const id = extractYouTubeId(url.trim());
  if (!id || BLOCKED_DEMO_YOUTUBE_IDS.has(id)) return null;
  return id;
}

export function getPrivacyEnhancedYouTubeEmbedUrl(url?: string | null): string | null {
  const id = getSafeYouTubeId(url);
  return id
    ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`
    : null;
}

export function buildWhatsAppHref(
  rawPhoneOrUrl?: string | null,
  message?: string
): string | null {
  if (!rawPhoneOrUrl) return null;
  const trimmed = rawPhoneOrUrl.trim();
  let digits = '';

  if (/^https?:\/\/wa\.me\//i.test(trimmed)) {
    const match = trimmed.match(/wa\.me\/(\d+)/i);
    digits = match?.[1] ?? '';
  } else {
    digits = trimmed.replace(/\D/g, '');
  }

  if (digits.length < 8) return null;
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  const base = `https://wa.me/${digits}`;
  if (!message || !message.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}
