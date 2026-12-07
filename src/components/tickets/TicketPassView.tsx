'use client';

import Link from 'next/link';
import { Download, CheckCircle2, Calendar, MapPin, ArrowLeft } from 'lucide-react';
import type { TicketRecord } from '@/lib/types';

interface TicketPassViewProps {
  ticket: TicketRecord;
  qrDataUrl: string;
  isDemo: boolean;
}

export function TicketPassView({ ticket, qrDataUrl, isDemo }: TicketPassViewProps) {
  const handleDownloadQr = () => {
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `lemon-ticket-${ticket.ticket_code}.png`;
    a.click();
  };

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
    <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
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

      <div className="lmg-card overflow-hidden p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-ink/10 pb-4">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
            <CheckCircle2 className="h-4 w-4 text-pinkbg" />
            Ticket Confirmed
          </span>
          <span className="rounded-full bg-pinksoft px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
            {isCheckedIn ? 'Checked In' : 'Valid Entry'}
          </span>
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
            <p className="mt-1 text-xs text-muted">{ticket.attendee_name}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-ink"
            >
              <Download className="h-4 w-4" />
              Download QR Pass
            </button>

            <Link
              href={`/dashboard/checkin/${ticket.event_id}`}
              className="inline-flex items-center justify-center rounded-full border-2 border-ink bg-white px-5 py-3 text-xs font-semibold text-ink hover:bg-pinksoft"
            >
              Door Scanner
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
