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
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Lemon Music Group
      </Link>

      <div className="hardware-panel space-y-6 rounded-2xl p-6 sm:p-10">
        <div className="border-b border-hairline pb-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-lemon">
            DATA PROTECTION // GDPR
          </p>
          <h1 className="mt-2 font-sans text-3xl font-semibold text-white">Privacy Policy</h1>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-silver">
          <p>
            <strong className="text-white">Controller:</strong> Lemon Music Group — Owner: Kingsley
            Poku (Einzelunternehmen, Germany). Contact:{' '}
            <a href="mailto:contact@lemonmusicgroup.com" className="text-lemon hover:underline">
              contact@lemonmusicgroup.com
            </a>
            .
          </p>
          <p>
            <strong className="text-white">Studio Inquiries:</strong> Details submitted through the
            High-Ticket Studio Inquiry form are stored securely in Supabase solely to evaluate
            potential collaborations and respond to your inquiry.
          </p>
          <p>
            <strong className="text-white">Event Ticketing &amp; Stripe Connect:</strong> When
            purchasing or hosting event tickets, payment data is processed directly by Stripe
            (Stripe Connect Express). Attendee name, email, and unique QR pass codes are stored to
            issue tickets and enable door check-in by the event organizer.
          </p>
          <p>
            <strong className="text-white">Your Rights:</strong> You may request access, correction,
            or deletion of your stored personal data at any time by emailing{' '}
            <a href="mailto:contact@lemonmusicgroup.com" className="text-lemon hover:underline">
              contact@lemonmusicgroup.com
            </a>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
