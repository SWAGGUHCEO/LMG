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
} from 'lucide-react';
import { formatAgePolicy, formatDobDisplay } from '@/lib/format';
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

  /**
   * Renders a crisp Pink & White high-resolution mobile wallet ticket card PNG
   * with embedded QR code, legal name, DOB, and event metadata so attendees can
   * save it straight to iPhone Photos / Android Gallery (works offline at venues).
   */
  const handleSaveMobilePassCard = async (ticket: TicketRecord, qrDataUrl: string) => {
    try {
      const width = 1080;
      const height = 1640;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Pink brand background
      ctx.fillStyle = '#FF3B9A';
      ctx.fillRect(0, 0, width, height);

      // Header wordmark
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LEMON MUSIC GROUP', width / 2, 102);

      // White card container with crisp black editorial border
      const cardX = 72;
      const cardY = 150;
      const cardW = width - 144;
      const cardH = height - 230;
      const radius = 36;

      ctx.beginPath();
      ctx.moveTo(cardX + radius, cardY);
      ctx.lineTo(cardX + cardW - radius, cardY);
      ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + radius);
      ctx.lineTo(cardX + cardW, cardY + cardH - radius);
      ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - radius, cardY + cardH);
      ctx.lineTo(cardX + radius, cardY + cardH);
      ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - radius);
      ctx.lineTo(cardX, cardY + radius);
      ctx.quadraticCurveTo(cardX, cardY, cardX + radius, cardY);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#111111';
      ctx.stroke();

      // Tier & age pill text
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FF3B9A';
      ctx.font = 'bold 28px monospace';
      const tierLine = `${(ticket.tier_name || 'GENERAL ADMISSION').toUpperCase()} · ${formatAgePolicy(ticket.event_min_age).toUpperCase()}`;
      ctx.fillText(tierLine, cardX + 56, cardY + 86);

      // Event title
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 54px -apple-system, BlinkMacSystemFont, sans-serif';
      const titleText = (ticket.event_title || 'Lemon Music Group Event').slice(0, 32);
      ctx.fillText(titleText, cardX + 56, cardY + 162);

      // Date & Venue
      const dateStr = ticket.event_date
        ? new Date(ticket.event_date).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'TBA';
      ctx.fillStyle = '#52525B';
      ctx.font = '600 30px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(dateStr, cardX + 56, cardY + 225);
      ctx.fillText(`${ticket.venue_name || 'TBA'}, ${ticket.city || ''}`, cardX + 56, cardY + 270);

      // Soft pink QR panel
      const qrBoxX = cardX + 56;
      const qrBoxY = cardY + 325;
      const qrBoxW = cardW - 112;
      const qrBoxH = 680;
      ctx.fillStyle = '#FFE5F2';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH);
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 4;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH);

      // Draw QR image centered
      const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = qrDataUrl;
      });
      const qrSize = 480;
      const qrDrawX = width / 2 - qrSize / 2;
      const qrDrawY = qrBoxY + 60;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrDrawX - 18, qrDrawY - 18, qrSize + 36, qrSize + 36);
      ctx.strokeRect(qrDrawX - 18, qrDrawY - 18, qrSize + 36, qrSize + 36);
      ctx.drawImage(qrImg, qrDrawX, qrDrawY, qrSize, qrSize);

      // Code under QR
      ctx.textAlign = 'center';
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 46px monospace';
      ctx.fillText(ticket.ticket_code, width / 2, qrBoxY + qrBoxH - 42);

      // Legal Name + DOB block
      ctx.textAlign = 'left';
      ctx.fillStyle = '#52525B';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('LEGAL NAME (PHOTO ID REQUIRED)', cardX + 56, cardY + 1090);

      ctx.fillStyle = '#111111';
      ctx.font = 'bold 46px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(ticket.attendee_name, cardX + 56, cardY + 1152);

      if (ticket.attendee_dob) {
        ctx.fillStyle = '#52525B';
        ctx.font = '600 28px monospace';
        ctx.fillText(`DOB: ${formatDobDisplay(ticket.attendee_dob)}`, cardX + 56, cardY + 1205);
      }

      ctx.fillStyle = '#FF3B9A';
      ctx.font = '600 25px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(
        'Present valid government photo ID matching this pass at entry.',
        cardX + 56,
        cardY + 1315
      );

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `lemon-pass-${ticket.ticket_code}.png`;
      a.click();
    } catch {
      // Fallback to raw QR download
      const a = document.createElement('a');
      a.href = qrDataUrl;
      a.download = `lemon-ticket-${ticket.ticket_code}.png`;
      a.click();
    }
  };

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

        return (
          <div key={ticket.id} className="lmg-card overflow-hidden p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-ink/10 pb-4">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                <CheckCircle2 className="h-4 w-4 text-pinkbg" />
                {passes.length > 1
                  ? `Ticket ${idx + 1} of ${passes.length} Confirmed`
                  : 'Ticket Confirmed'}
              </span>
              <div className="flex items-center gap-1.5">
                {ticket.event_min_age && ticket.event_min_age > 0 ? (
                  <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                    {formatAgePolicy(ticket.event_min_age)}
                  </span>
                ) : null}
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
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-ink/15 bg-pinksoft/45 px-4 py-3 text-xs font-medium text-ink">
                <ShieldCheck className="h-4 w-4 shrink-0 text-pinkbg" />
                <span>Bring valid government photo ID matching the legal name on this pass.</span>
              </div>

              {/* Wallet, Calendar & Email Actions */}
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

                  <button
                    type="button"
                    onClick={() => handleSaveMobilePassCard(ticket, qrDataUrl)}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink bg-white px-5 py-3 text-xs font-semibold text-ink transition-colors hover:bg-pinksoft"
                  >
                    <Download className="h-4 w-4" />
                    Save Image Pass (PNG)
                  </button>
                </div>

                <a
                  href={`/api/tickets/${encodeURIComponent(ticket.ticket_code)}/calendar`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-pinksoft"
                >
                  <CalendarPlus className="h-4 w-4" />
                  Add to Calendar (.ics)
                </a>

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
