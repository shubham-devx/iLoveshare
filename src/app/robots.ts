import type { MetadataRoute } from 'next';

const BASE_URL = 'https://iloveshares.in';

/**
 * robots.txt for iLoveShares
 *
 * - Allows crawling of all public pages
 * - Disallows auth flow pages (noindex is handled at page-metadata level too)
 * - Disallows all private dashboard routes
 * - Disallows all API routes
 * - Disallows the Supabase auth callback handler
 * - Disallows private experience viewer URLs (/e/) — these are noindex already
 * - Does NOT block _next/static, _next/image, fonts or public assets
 *   (those are served correctly and needed for rendering)
 * - References the production sitemap
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard/',
          '/api/',
          '/auth/',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
          '/e/',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
