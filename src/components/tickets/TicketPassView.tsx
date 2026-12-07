'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Download, CheckCircle2, Calendar, MapPin, ArrowLeft, ShieldCheck } from 'lucide-react';
import type { TicketRecord } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

interface TicketPassViewProps {
  ticket: TicketRecord;
  qrDataUrl: string;
  isDemo: boolean;
}

export function TicketPassView({ ticket, qrDataUrl, isDemo }: TicketPassViewProps) {
  const { playSound } = useSystem();

  const handleDownloadQr = () => {
    playSound('click');
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `lemon-pass-${ticket.ticket_code}.png`;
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
    <main className="mx-auto max-w-2xl px-4 pt-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-stone hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Lemon Ecosystem
        </Link>
        {isDemo && (
          <span className="rounded-full bg-aluminum px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-stone">
            PREVIEW QR PASS
          </span>
        )}
      </div>

      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-cobalt/30 bg-cobalt/5 px-4 py-3">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-cobalt" />
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-cobalt">
            PASS ISSUED · ENTRY CONFIRMED
          </p>
          <p className="text-xs text-stone">
            Save a screenshot or download the QR code below for instant door check-in.
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="te-panel overflow-hidden rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-groove bg-chalk px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-citrus ring-1 ring-ink/15" />
            <span className="font-mono text-xs font-semibold tracking-[0.18em] text-ink">
              LEMON MUSIC GROUP PASS
            </span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${
              isCheckedIn ? 'bg-aluminum text-stone' : 'bg-cobalt text-paper'
            }`}
          >
            {isCheckedIn ? 'CHECKED IN' : 'VALID ENTRY'}
          </span>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cobalt">
              {ticket.tier_name || 'GENERAL ADMISSION'}
            </p>
            <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {ticket.event_title}
            </h1>
          </div>

          <div className="grid gap-3 font-mono text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-groove bg-chalk p-3.5">
              <span className="flex items-center gap-1.5 text-[10px] uppercase text-stone">
                <Calendar className="h-3 w-3 text-cobalt" />
                DATE
              </span>
              <span className="mt-1 block font-medium text-ink">{formattedDate}</span>
            </div>
            <div className="rounded-xl border border-groove bg-chalk p-3.5">
              <span className="flex items-center gap-1.5 text-[10px] uppercase text-stone">
                <MapPin className="h-3 w-3 text-signal" />
                VENUE
              </span>
              <span className="mt-1 block font-medium text-ink">
                {ticket.venue_name}, {ticket.city}
              </span>
            </div>
          </div>

          <div className="border-t border-dashed border-groove pt-6">
            <div className="te-recessed flex flex-col items-center justify-center rounded-2xl p-6 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`Scannable QR ticket code ${ticket.ticket_code}`}
                className="h-52 w-52 rounded-xl border border-groove bg-paper p-3 shadow-sm"
              />
              <p className="mt-4 font-mono text-lg font-bold tracking-[0.2em] text-ink">
                {ticket.ticket_code}
              </p>
              <p className="mt-1 font-mono text-xs text-stone">
                HOLDER: <span className="font-semibold text-ink">{ticket.attendee_name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleDownloadQr}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-xs font-medium text-paper transition-colors hover:bg-signal"
            >
              <Download className="h-4 w-4" />
              <span>Download QR Pass (PNG)</span>
            </motion.button>

            <Link
              href={`/dashboard/checkin/${ticket.event_id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-groove bg-chalk px-4 py-3 text-xs font-medium text-ink hover:border-cobalt hover:text-cobalt"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Test Door Scanner</span>
            </Link>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
