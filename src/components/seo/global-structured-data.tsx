/**
 * Global site-wide structured data for iLoveShares.
 *
 * Renders:
 *  - WebSite schema (enables Google Sitelinks Search Box if eligible)
 *  - Organization schema (brand identity, logo)
 *
 * Injected once in the root layout so it appears on every page.
 * Page-specific schemas (WebPage, BreadcrumbList) are added per-page.
 */

import { JsonLd } from './json-ld';

const SITE_URL = 'https://iloveshares.in';

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'iLoveShares',
  alternateName: 'iLoveShares — Personalized Digital Celebrations',
  url: SITE_URL,
  description:
    'iLoveShares is a digital celebration platform where you can create and send personalized experiences — birthday surprises, love letters, proposals, anniversary dedications, and more.',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/explore?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'iLoveShares',
  url: SITE_URL,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/logo.png`,
    width: 400,
    height: 256,
  },
  description:
    'iLoveShares is a digital celebration platform where you can create and send personalized experiences — birthday surprises, love letters, proposals, anniversary dedications, and more — to the people who matter most.',
  contactPoint: {
    '@type': 'ContactPoint',
    email: 'mhn.technical.help7@gmail.com',
    contactType: 'customer support',
    availableLanguage: ['English'],
  },
  sameAs: [
    // Only verified social profiles present in the project footer
    // instagram.com and x.com in the footer are placeholder hrefs (not brand-specific URLs)
    // so they are intentionally omitted here to avoid invalid sameAs entries
  ],
  foundingLocation: {
    '@type': 'Place',
    addressCountry: 'IN',
  },
};

export function GlobalStructuredData() {
  return (
    <>
      <JsonLd schema={websiteSchema} />
      <JsonLd schema={organizationSchema} />
    </>
  );
}
