'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { normalizeCountryCode } from '@/lib/compliance';
import { formatDobDisplay } from '@/lib/format';

interface ParentConfirmClientProps {
  token: string;
  eventTitle: string;
  eventDate: string;
  venueLine: string;
  countryCode: string;
  ticketCode: string;
  minorName: string;
  minorDob: string;
  parentName: string;
  parentPhone: string;
  companionName: string;
  companionTicketCode: string;
  initialConfirmedAt: string | null;
}

export function ParentConfirmClient({
  token,
  eventTitle,
  eventDate,
  venueLine,
  countryCode,
  ticketCode,
  minorName,
  minorDob,
  parentName,
  parentPhone,
  companionName,
  companionTicketCode,
  initialConfirmedAt,
}: ParentConfirmClientProps) {
  const [confirmedAt, setConfirmedAt] = useState<string | null>(initialConfirmedAt);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGerman = normalizeCountryCode(countryCode) === 'DE';
  const formattedDate = new Date(eventDate).toLocaleDateString(isGerman ? 'de-DE' : 'en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/guardian-confirm/${encodeURIComponent(token)}`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not confirm authorization.');
      setConfirmedAt(data.confirmedAt || new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Confirmation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="lmg-card space-y-6 p-6 sm:p-8">
        <div>
          <span className="inline-block rounded-full bg-pinksoft px-3 py-1 font-mono text-[11px] font-bold uppercase text-ink">
            {isGerman
              ? 'Eltern-Bestätigung · § 5 JuSchG Muttizettel'
              : 'Parent / Legal Guardian Confirmation'}
          </span>
          <h1 className="mt-3 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {isGerman ? 'Erziehungsbeauftragung bestätigen' : 'Confirm Parental Authorization'}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Review the minor, designated adult companion, and event details below before confirming.
          </p>
        </div>

        <div className="space-y-3 rounded-2xl border-2 border-ink bg-pinksoft/50 p-4 text-sm">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase text-pinkbg">Event</p>
            <p className="font-sans font-bold text-ink">{eventTitle}</p>
            <p className="text-xs text-muted">
              {formattedDate} · {venueLine}
            </p>
          </div>

          <div className="grid gap-3 border-t border-ink/15 pt-3 sm:grid-cols-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase text-muted">Minor Attendee</p>
              <p className="font-bold text-ink">{minorName}</p>
              <p className="font-mono text-xs text-muted">DOB: {formatDobDisplay(minorDob)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase text-muted">
                Designated Adult Companion
              </p>
              <p className="font-bold text-ink">{companionName}</p>
              <p className="font-mono text-xs text-muted">Ticket: {companionTicketCode || 'Linked'}</p>
            </div>
          </div>

          <div className="border-t border-ink/15 pt-3">
            <p className="font-mono text-[10px] font-bold uppercase text-muted">
              Parent / Legal Guardian
            </p>
            <p className="font-bold text-ink">{parentName}</p>
            <p className="font-mono text-xs text-muted">Emergency Phone: {parentPhone}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-ink/20 bg-zinc-50 p-3.5 text-xs text-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pinkbg" />
          <span>
            <strong>Privacy Notice:</strong> No ID card photos are uploaded online. For door entry,
            print and sign the PDF and present physical photo IDs per local law and venue policy.
          </span>
        </div>

        {error && (
          <p className="rounded-xl bg-pinksoft px-3.5 py-2.5 text-xs font-semibold text-ink">
            {error}
          </p>
        )}

        {confirmedAt ? (
          <div className="space-y-4 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <p className="font-sans text-sm font-bold">
                Parental Authorization Confirmed ({new Date(confirmedAt).toLocaleString('en-US')})
              </p>
            </div>
            <p className="text-xs text-emerald-900">
              The door QR scanner now shows parent confirmation on file for {minorName}. Remember to
              bring the signed PDF and physical IDs to the venue.
            </p>
            {ticketCode && (
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={`/api/tickets/${encodeURIComponent(ticketCode)}/guardian-pass/pdf`}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-2.5 text-xs font-semibold text-white hover:bg-ink"
                >
                  <Download className="h-4 w-4" />
                  {isGerman ? 'Download Muttizettel (PDF)' : 'Download Guardian Pass (PDF)'}
                </a>
                <Link
                  href={`/tickets/${encodeURIComponent(ticketCode)}`}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-5 py-2.5 text-xs font-semibold text-ink hover:bg-pinksoft"
                >
                  View Ticket Pass
                </Link>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-ink disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? 'Confirming...'
              : isGerman
                ? 'Erziehungsbeauftragung digital bestätigen'
                : 'Confirm Parental Authorization'}
          </button>
        )}
      </div>
    </main>
  );
}
