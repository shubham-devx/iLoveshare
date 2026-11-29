import Link from 'next/link';
import type { Metadata } from 'next';
import { ROUTES } from '@/lib/constants';
import { Navigation } from '@/components/layout/navigation';
import { Footer } from '@/components/layout/footer';

export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'The page you are looking for could not be found on iLoveShares.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-brand-background">
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-6 pt-28 pb-20">
        <div className="text-center max-w-lg">
          <p className="text-sm font-medium uppercase tracking-widest text-brand-primary mb-3">
            404 — Page Not Found
          </p>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-brand-text mb-4">
            We couldn&apos;t find that page
          </h1>
          <p className="text-brand-muted text-base mb-8">
            The link may have expired, moved, or been typed incorrectly. Let&apos;s get you back to creating memorable moments on iLoveShares.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={ROUTES.HOME}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-brand-primary text-white font-semibold text-sm hover:bg-brand-primary/90 transition-colors"
            >
              Back to Home
            </Link>
            <Link
              href={ROUTES.EXPLORE}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-brand-border text-brand-text font-semibold text-sm hover:border-brand-primary hover:text-brand-primary transition-colors"
            >
              Explore Experiences
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
