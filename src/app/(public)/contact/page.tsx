import type { Metadata } from 'next';
import ContactForm from './contact-form';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Get in touch with iLoveShares. We reply to all messages within 24 hours.',
  alternates: {
    canonical: 'https://iloveshares.in/contact',
  },
  openGraph: {
    url: 'https://iloveshares.in/contact',
  },
};

// Statically generated — revalidate every 24 hours
export const revalidate = 86400;

export default function ContactPage() {
  return <ContactForm />;
}
