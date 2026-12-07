import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for Lemon Music Group Studio and Event Ticketing Platform.',
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-stone hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Lemon Music Group
      </Link>

      <div className="te-panel space-y-6 rounded-3xl p-6 sm:p-10">
        <div className="border-b border-groove pb-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">
            PLATFORM &amp; STUDIO TERMS
          </p>
          <h1 className="mt-2 font-sans text-3xl font-semibold text-ink">Terms of Service</h1>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-stone">
          <p>
            <strong className="text-ink">1. Studio Services:</strong> Creative Direction, Executive
            Production, and Brand Psychology engagements are governed by separate written agreements
            confirmed after application review.
          </p>
          <p>
            <strong className="text-ink">2. Ticketing Platform Role:</strong> Lemon Music Group
            provides ticketing technology (&ldquo;Connect the World&rdquo;) enabling independent
            organizers to sell event passes directly via Stripe Connect Express. Each organizer is
            solely responsible for event execution, venue safety, local permits, and refund
            policies.
          </p>
          <p>
            <strong className="text-ink">3. Platform Fees:</strong> Organizers pay 0€ upfront. Lemon
            Music Group automatically collects a platform fee of $1.00 flat or 2% per paid ticket
            via Stripe Connect application fees (excluding active promotional zero-fee allowances).
          </p>
          <p>
            <strong className="text-ink">4. Contact:</strong> Questions regarding these terms can be
            sent to{' '}
            <a
              href="mailto:contact@lemonmusicgroup.com"
              className="font-medium text-cobalt hover:underline"
            >
              contact@lemonmusicgroup.com
            </a>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
