import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/server/publicData';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/api/', '/legal/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
