import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Lemon Music Group studio inquiries and event ticketing.',
};

export default function PrivacyPage() {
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
            DATA PROTECTION · GDPR
          </p>
          <h1 className="mt-2 font-sans text-3xl font-semibold text-ink">Privacy Policy</h1>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-stone">
          <p>
            <strong className="text-ink">Controller:</strong> Lemon Music Group — Owner: Kingsley
            Poku (Einzelunternehmen, Germany). Contact:{' '}
            <a
              href="mailto:contact@lemonmusicgroup.com"
              className="font-medium text-cobalt hover:underline"
            >
              contact@lemonmusicgroup.com
            </a>
            .
          </p>
          <p>
            <strong className="text-ink">Studio Inquiries:</strong> Details submitted through the
            Studio Inquiry form are stored securely in Supabase solely to evaluate potential
            collaborations and respond to your inquiry.
          </p>
          <p>
            <strong className="text-ink">Event Ticketing &amp; Stripe Connect:</strong> When
            purchasing or hosting event tickets, payment data is processed directly by Stripe
            (Stripe Connect Express). Attendee name, email, and unique QR pass codes are stored to
            issue tickets and enable door check-in by the event organizer.
          </p>
          <p>
            <strong className="text-ink">Your Rights:</strong> You may request access, correction,
            or deletion of your stored personal data at any time by emailing{' '}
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
