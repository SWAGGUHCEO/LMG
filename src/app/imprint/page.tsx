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
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Lemon Music Group
      </Link>

      <div className="hardware-panel space-y-8 rounded-2xl p-6 sm:p-10">
        <div className="border-b border-hairline pb-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-lemon">
            LEGAL NOTICE // IMPRESSUM (§ 5 DDG)
          </p>
          <h1 className="mt-2 font-sans text-3xl font-semibold text-white">Imprint</h1>
          <p className="mt-2 text-sm text-silver">
            Registered in Germany as a Sole Proprietorship (<em>Einzelunternehmen</em>), operating
            internationally.
          </p>
        </div>

        <dl className="space-y-4 font-mono text-xs">
          <div className="grid gap-1 border-b border-hairline pb-4 sm:grid-cols-3">
            <dt className="text-silver">BUSINESS NAME</dt>
            <dd className="text-white sm:col-span-2">Lemon Music Group</dd>
          </div>
          <div className="grid gap-1 border-b border-hairline pb-4 sm:grid-cols-3">
            <dt className="text-silver">OWNER &amp; RESPONSIBLE (§ 18 Abs. 2 MStV)</dt>
            <dd className="text-white sm:col-span-2">Kingsley Poku</dd>
          </div>
          <div className="grid gap-1 border-b border-hairline pb-4 sm:grid-cols-3">
            <dt className="text-silver">LEGAL FORM</dt>
            <dd className="text-white sm:col-span-2">
              Sole Proprietorship (Einzelunternehmen), registered in Germany · International
              Operations
            </dd>
          </div>
          <div className="grid gap-1 border-b border-hairline pb-4 sm:grid-cols-3">
            <dt className="text-silver">PHONE</dt>
            <dd className="sm:col-span-2">
              <a href="tel:+4915258402132" className="text-lemon hover:underline">
                +49 152 58402132
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-b border-hairline pb-4 sm:grid-cols-3">
            <dt className="text-silver">EMAIL</dt>
            <dd className="sm:col-span-2">
              <a href="mailto:contact@lemonmusicgroup.com" className="text-lemon hover:underline">
                contact@lemonmusicgroup.com
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-b border-hairline pb-4 sm:grid-cols-3">
            <dt className="text-silver">VAT ID (USt-IdNr. § 27a UStG)</dt>
            <dd className="text-white sm:col-span-2">DE464339483</dd>
          </div>
        </dl>

        <div className="space-y-2 text-xs leading-relaxed text-silver">
          <p className="font-mono text-[11px] uppercase tracking-wider text-white">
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
