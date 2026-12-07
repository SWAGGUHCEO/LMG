import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Lemon Music Group.',
};

export default function PrivacyPage() {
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
        <h1 className="font-sans text-3xl font-bold text-ink">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-ink">
          Controller: Lemon Music Group — Owner: Kingsley Poku (Einzelunternehmen, Germany).
          Contact:{' '}
          <a
            href="mailto:contact@lemonmusicgroup.com"
            className="font-semibold text-pinkbg hover:underline"
          >
            contact@lemonmusicgroup.com
          </a>
          .
        </p>
        <p className="text-sm leading-relaxed text-muted">
          We only process the contact and ticketing information you explicitly submit to reply to
          studio inquiries, issue event tickets, and process payouts via Stripe Connect.
        </p>
      </div>
    </main>
  );
}
