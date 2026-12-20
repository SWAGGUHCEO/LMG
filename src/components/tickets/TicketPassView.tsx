'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Download,
  CheckCircle2,
  Calendar,
  MapPin,
  ArrowLeft,
  ShieldCheck,
  Wallet,
  Mail,
  CalendarPlus,
  FileCheck2,
} from 'lucide-react';
import { getGuardianDocumentTitle, getTicketComplianceBadge } from '@/lib/compliance';
import { calculateAgeOnDate, formatDobDisplay } from '@/lib/format';
import type { TicketRecord } from '@/lib/types';

interface PassItem {
  ticket: TicketRecord;
  qrDataUrl: string;
}

interface TicketPassViewProps {
  passes: PassItem[];
  isDemo: boolean;
  capabilities: {
    appleWallet: boolean;
    googleWallet: boolean;
    emailEnabled: boolean;
  };
}

export function TicketPassView({ passes, isDemo, capabilities }: TicketPassViewProps) {
  const [resendingCode, setResendingCode] = useState<string | null>(null);
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);

  const handleResendEmail = async (code: string) => {
    setResendingCode(code);
    setEmailFeedback(null);
    try {
      const res = await fetch('/api/tickets/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailFeedback(data.error || 'Could not send email.');
      } else {
        setEmailFeedback(`QR ticket email sent to ${data.sentTo}.`);
      }
    } catch {
      setEmailFeedback('Could not send ticket email.');
    } finally {
      setResendingCode(null);
    }
  };

  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Lemon Music Group
        </Link>
        {isDemo && (
          <span className="rounded-full border border-ink bg-white px-3 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink">
            Preview Pass
          </span>
        )}
      </div>

      {emailFeedback && (
        <div className="lmg-card px-4 py-3 text-xs font-semibold text-ink">{emailFeedback}</div>
      )}

      {passes.map(({ ticket, qrDataUrl }, idx) => {
        const formattedDate = ticket.event_date
          ? new Date(ticket.event_date).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : 'TBA';
        const isCheckedIn = ticket.status === 'checked_in';
        const attendeeAge = calculateAgeOnDate(ticket.attendee_dob, ticket.event_date);
        const compliance = getTicketComplianceBadge({
          countryCode: ticket.event_country_code,
          agePolicyCode: ticket.event_age_policy_code,
          minAge: ticket.event_min_age,
          curfewTime: ticket.event_curfew_time,
          isMinorTicket: ticket.is_minor_ticket,
          requiresGuardianPass: ticket.requires_guardian_pass,
          attendeeAgeOnEventDate: attendeeAge,
          guardianPass: ticket.guardian_pass,
        });
        const showGuardianModule = Boolean(
          compliance.isMinor ||
            ticket.event_guardian_pass_enabled ||
            ticket.guardian_pass
        );
        const guardianTitle = getGuardianDocumentTitle(ticket.event_country_code);
        const isGerman = ticket.event_country_code === 'DE';

        return (
          <div key={ticket.id} className="lmg-card overflow-hidden p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-4">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                <CheckCircle2 className="h-4 w-4 text-pinkbg" />
                {passes.length > 1
                  ? `Ticket ${idx + 1} of ${passes.length} Confirmed`
                  : 'Ticket Confirmed'}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  {compliance.shortBadge}
                </span>
                <span className="rounded-full bg-pinksoft px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                  {isCheckedIn ? 'Checked In' : 'Valid Entry'}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-6">
              <div>
                <p className="font-mono text-xs font-semibold text-pinkbg">
                  {ticket.tier_name || 'General Admission'}
                </p>
                <h1 className="mt-1 font-sans text-2xl font-bold text-ink sm:text-3xl">
                  {ticket.event_title}
                </h1>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-pinksoft/60 p-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <Calendar className="h-3.5 w-3.5 text-pinkbg" />
                    Date
                  </span>
                  <span className="mt-1 block text-sm font-bold text-ink">{formattedDate}</span>
                </div>
                <div className="rounded-xl bg-pinksoft/60 p-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <MapPin className="h-3.5 w-3.5 text-pinkbg" />
                    Venue
                  </span>
                  <span className="mt-1 block text-sm font-bold text-ink">
                    {ticket.venue_name}, {ticket.city}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-ink/20 bg-pinksoft/35 p-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt={`Ticket QR code ${ticket.ticket_code}`}
                  className="h-52 w-52 rounded-xl border-2 border-ink bg-white p-2.5"
                />
                <p className="mt-4 font-mono text-lg font-bold tracking-widest text-ink">
                  {ticket.ticket_code}
                </p>
                <p className="mt-2 font-sans text-base font-bold text-ink">
                  {ticket.attendee_name}
                </p>
                {ticket.attendee_dob && (
                  <p className="font-mono text-xs text-muted">
                    DOB: {formatDobDisplay(ticket.attendee_dob)}
                  </p>
                )}
                <span className="mt-3 rounded-full border border-ink bg-white px-3 py-1 font-mono text-[10px] font-bold uppercase text-ink">
                  {compliance.badge}
                </span>
              </div>

              {/* Digital Guardian Pass / German Muttizettel Module */}
              {showGuardianModule && (
                <div className="space-y-3 rounded-2xl border-2 border-ink bg-pinksoft/70 p-4">
                  <div className="flex items-start gap-2.5">
                    <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
                    <div>
                      <p className="font-sans text-sm font-bold text-ink">{guardianTitle}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink/90">
                        {compliance.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/tickets/${encodeURIComponent(ticket.ticket_code)}/guardian-pass`}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-pinkbg"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      {ticket.guardian_pass
                        ? isGerman
                          ? 'Edit Muttizettel'
                          : 'Edit Guardian Pass'
                        : isGerman
                          ? 'Create Muttizettel (§ 5 JuSchG)'
                          : 'Create Guardian Pass'}
                    </Link>

                    {ticket.guardian_pass && (
                      <a
                        href={`/api/tickets/${encodeURIComponent(ticket.ticket_code)}/guardian-pass/pdf`}
                        className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-pinksoft"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {isGerman ? 'Muttizettel PDF' : 'Guardian Pass PDF'}
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2.5 rounded-xl border border-ink/15 bg-pinksoft/45 px-4 py-3 text-xs font-medium text-ink">
                <ShieldCheck className="h-4 w-4 shrink-0 text-pinkbg" />
                <span>Bring valid government photo ID matching the legal name on this pass.</span>
              </div>

              {/* Download, Wallet, Calendar & Email Actions */}
              <div className="space-y-2.5">
                {(capabilities.appleWallet || capabilities.googleWallet) && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {capabilities.appleWallet && (
                      <a
                        href={`/api/tickets/${encodeURIComponent(ticket.ticket_code)}/wallet/apple`}
                        className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink bg-ink px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-pinkbg"
                      >
                        <Wallet className="h-4 w-4" />
                        Add to Apple Wallet
                      </a>
                    )}
                    {capabilities.googleWallet && (
                      <a
                        href={`/api/tickets/${encodeURIComponent(ticket.ticket_code)}/wallet/google`}
                        className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink bg-ink px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-pinkbg"
                      >
                        <Wallet className="h-4 w-4" />
                        Add to Google Wallet
                      </a>
                    )}
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <a
                    href={`/api/tickets/${encodeURIComponent(ticket.ticket_code)}/download`}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-ink"
                  >
                    <Download className="h-4 w-4" />
                    Download Ticket (PDF)
                  </a>

                  <a
                    href={`/api/tickets/${encodeURIComponent(ticket.ticket_code)}/calendar`}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink bg-white px-5 py-3 text-xs font-semibold text-ink transition-colors hover:bg-pinksoft"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Add to Calendar (.ics)
                  </a>
                </div>

                {capabilities.emailEnabled && !isDemo && (
                  <button
                    type="button"
                    disabled={resendingCode === ticket.ticket_code}
                    onClick={() => handleResendEmail(ticket.ticket_code)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink/25 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink disabled:opacity-50"
                  >
                    <Mail className="h-3.5 w-3.5 text-pinkbg" />
                    {resendingCode === ticket.ticket_code
                      ? 'Sending Email...'
                      : `Email QR Pass to ${ticket.attendee_email}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </main>
  );
}
