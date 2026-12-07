import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Imprint (Impressum)',
  description:
    'Legal notice for Lemon Music Group — Sole Proprietorship (Einzelunternehmen) owned by Kingsley Poku.',
};

export default function ImprintPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-stone hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Lemon Music Group
      </Link>

      <div className="te-panel space-y-8 rounded-3xl p-6 sm:p-10">
        <div className="border-b border-groove pb-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">
            LEGAL NOTICE · IMPRESSUM (§ 5 DDG)
          </p>
          <h1 className="mt-2 font-sans text-3xl font-semibold text-ink">Imprint</h1>
          <p className="mt-2 text-sm text-stone">
            Registered in Germany as a Sole Proprietorship (<em>Einzelunternehmen</em>), operating
            internationally.
          </p>
        </div>

        <dl className="space-y-4 font-mono text-xs">
          <div className="grid gap-1 border-b border-groove pb-4 sm:grid-cols-3">
            <dt className="text-stone">BUSINESS NAME</dt>
            <dd className="font-medium text-ink sm:col-span-2">Lemon Music Group</dd>
          </div>
          <div className="grid gap-1 border-b border-groove pb-4 sm:grid-cols-3">
            <dt className="text-stone">OWNER &amp; RESPONSIBLE (§ 18 Abs. 2 MStV)</dt>
            <dd className="font-medium text-ink sm:col-span-2">Kingsley Poku</dd>
          </div>
          <div className="grid gap-1 border-b border-groove pb-4 sm:grid-cols-3">
            <dt className="text-stone">LEGAL FORM</dt>
            <dd className="font-medium text-ink sm:col-span-2">
              Sole Proprietorship (Einzelunternehmen), registered in Germany · International
              Operations
            </dd>
          </div>
          <div className="grid gap-1 border-b border-groove pb-4 sm:grid-cols-3">
            <dt className="text-stone">PHONE</dt>
            <dd className="sm:col-span-2">
              <a href="tel:+4915258402132" className="font-medium text-cobalt hover:underline">
                +49 152 58402132
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-b border-groove pb-4 sm:grid-cols-3">
            <dt className="text-stone">EMAIL</dt>
            <dd className="sm:col-span-2">
              <a
                href="mailto:contact@lemonmusicgroup.com"
                className="font-medium text-cobalt hover:underline"
              >
                contact@lemonmusicgroup.com
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-b border-groove pb-4 sm:grid-cols-3">
            <dt className="text-stone">VAT ID (USt-IdNr. § 27a UStG)</dt>
            <dd className="font-medium text-ink sm:col-span-2">DE464339483</dd>
          </div>
        </dl>

        <div className="space-y-2 text-xs leading-relaxed text-stone">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
            Consumer Dispute Resolution (§ 36 VSBG)
          </p>
          <p>
            We are neither obliged nor willing to participate in dispute resolution proceedings
            before a consumer arbitration board.
          </p>
        </div>
      </div>
    </main>
  );
}
