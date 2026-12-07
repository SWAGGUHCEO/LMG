import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for Lemon Music Group.',
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lemon Music Group
      </Link>

      <div className="lmg-card space-y-5 p-6 sm:p-10">
        <h1 className="font-sans text-3xl font-bold text-ink">Terms of Service</h1>
        <p className="text-sm leading-relaxed text-muted">
          Studio services (Creative Direction, Executive Production, Brand Psychology) are governed
          by written project agreements. Event organizers using Lemon Music Group ticketing keep up
          to 98% of ticket revenue via Stripe Connect Express ($1.00 flat or 2% platform fee per
          paid ticket) and are responsible for event execution and local compliance.
        </p>
      </div>
    </main>
  );
}
