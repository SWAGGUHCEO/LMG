import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Imprint',
  description: 'Legal notice and business details for Lemon Music Group.',
};

export default function ImprintPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lemon Music Group
      </Link>

      <div className="lmg-card space-y-6 p-6 sm:p-10">
        <div className="border-b border-ink/10 pb-5">
          <h1 className="font-sans text-3xl font-bold text-ink">Imprint</h1>
          <p className="mt-1 text-sm text-muted">
            Official legal notice — Sole Proprietorship registered in Germany, operating globally.
          </p>
        </div>

        <dl className="space-y-4 text-sm">
          <div className="grid gap-1 border-b border-ink/10 pb-3 sm:grid-cols-3">
            <dt className="font-semibold text-muted">Business Name</dt>
            <dd className="font-semibold text-ink sm:col-span-2">Lemon Music Group</dd>
          </div>
          <div className="grid gap-1 border-b border-ink/10 pb-3 sm:grid-cols-3">
            <dt className="font-semibold text-muted">Responsible Owner</dt>
            <dd className="font-semibold text-ink sm:col-span-2">Kingsley Poku</dd>
          </div>
          <div className="grid gap-1 border-b border-ink/10 pb-3 sm:grid-cols-3">
            <dt className="font-semibold text-muted">Phone</dt>
            <dd className="sm:col-span-2">
              <a href="tel:+4915258402132" className="font-semibold text-pinkbg hover:underline">
                +49 152 58402132
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-b border-ink/10 pb-3 sm:grid-cols-3">
            <dt className="font-semibold text-muted">Email</dt>
            <dd className="sm:col-span-2">
              <a
                href="mailto:contact@lemonmusicgroup.com"
                className="font-semibold text-pinkbg hover:underline"
              >
                contact@lemonmusicgroup.com
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-b border-ink/10 pb-3 sm:grid-cols-3">
            <dt className="font-semibold text-muted">VAT ID</dt>
            <dd className="font-mono font-semibold text-ink sm:col-span-2">DE464339483</dd>
          </div>
        </dl>

        <p className="text-xs leading-relaxed text-muted">
          We are neither obliged nor willing to participate in dispute resolution proceedings before
          a consumer arbitration board.
        </p>
      </div>
    </main>
  );
}
