import type { MetadataRoute } from 'next';

const BASE_URL = 'https://iloveshares.in';

/**
 * Production-ready XML sitemap for iLoveShares.
 *
 * Rules:
 *  - Hardcodes the canonical domain https://iloveshares.in
 *  - Excludes auth pages (/login, /register, /forgot-password, /reset-password)
 *  - Excludes private dashboard pages (/dashboard/*)
 *  - Excludes API routes (/api/*)
 *  - Excludes /auth/callback (Supabase OAuth callback)
 *  - Excludes private experience URLs (/e/[token]) — user-specific, noindex
 *  - Uses real content-based lastModified dates (not build time)
 *  - Contact page has no lastModified — it has no meaningful content timestamp
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE_URL,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/explore`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/how-it-works`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/pricing`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date('2026-11-29'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];
}
