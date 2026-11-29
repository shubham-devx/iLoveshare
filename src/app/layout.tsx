import type { Metadata, Viewport } from 'next';
import { Playfair_Display, DM_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from 'sonner';
import { InstallAppFloat } from '@/components/ui/install-app-float';
import { APP_NAME, APP_DESCRIPTION, SITE_URL } from '@/lib/constants';
import { GlobalStructuredData } from '@/components/seo/global-structured-data';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
  preload: true,
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
  preload: true,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#B85C75',
};

export const metadata: Metadata = {
  // ── Canonical origin ────────────────────────────────────────────────────
  // metadataBase is required for Next.js to resolve relative OG / Twitter
  // image paths to absolute URLs in production.
  metadataBase: new URL(SITE_URL),

  // ── Titles ──────────────────────────────────────────────────────────────
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },

  // ── Description ─────────────────────────────────────────────────────────
  description: APP_DESCRIPTION,

  // ── Keywords ────────────────────────────────────────────────────────────
  keywords: [
    'digital celebration',
    'personalized surprise',
    'birthday surprise',
    'anniversary',
    'love letter',
    'marriage proposal',
    'iLoveShares',
    'send surprise online',
    'digital gift India',
  ],

  // ── Author / Creator ────────────────────────────────────────────────────
  authors: [{ name: 'iLoveShares Team' }],
  creator: 'iLoveShares',
  publisher: 'iLoveShares',

  // ── Canonical ───────────────────────────────────────────────────────────
  alternates: {
    canonical: SITE_URL,
  },

  // ── Open Graph ──────────────────────────────────────────────────────────
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    title: APP_NAME,
    description: APP_DESCRIPTION,
    siteName: APP_NAME,
    images: [
      {
        url: '/logo.png',
        width: 1200,
        height: 630,
        alt: 'iLoveShares — Personalized Digital Celebrations',
      },
    ],
  },

  // ── Twitter / X Card ────────────────────────────────────────────────────
  twitter: {
    card: 'summary_large_image',
    title: APP_NAME,
    description: APP_DESCRIPTION,
    images: ['/logo.png'],
  },

  // ── Indexing directives ─────────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // ── App icons ───────────────────────────────────────────────────────────
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icon-192.png',
    shortcut: '/icon.svg',
  },

};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${playfair.variable} ${dmSans.variable} font-sans antialiased`}
      >
        <GlobalStructuredData />
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <InstallAppFloat />
          <Toaster position="top-right" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
