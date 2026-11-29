import { HowItWorksSection } from '@/components/home/how-it-works';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'How It Works',
  description:
    'Learn how to create and send beautiful personalized digital surprises on iLoveShares in just a few minutes.',
  alternates: {
    canonical: 'https://iloveshares.in/how-it-works',
  },
  openGraph: {
    url: 'https://iloveshares.in/how-it-works',
  },
};

// Statically generated — revalidate every 24 hours
export const revalidate = 86400;

export default function HowItWorksPage() {
  return (
    <main className="min-h-screen bg-brand-background pt-24">
      <HowItWorksSection />
    </main>
  );
}
