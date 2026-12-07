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
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Lemon Ecosystem
        </Link>
        {isDemo && (
          <span className="rounded border border-lemon/40 bg-lemon/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-lemon">
            PREVIEW QR PASS
          </span>
        )}
      </div>

      {/* Confirmation Banner */}
      <div className="mb-6 flex items-center gap-3 rounded-xl border border-lemon/40 bg-lemon/10 px-4 py-3">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-lemon" />
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-lemon">
            PASS ISSUED // ENTRY CONFIRMED
          </p>
          <p className="text-xs text-zinc-200">
            Save a screenshot or download the QR code below for instant door check-in.
          </p>
        </div>
      </div>

      {/* Mobile-Ready Neo-Arcade QR Pass */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="hardware-panel overflow-hidden rounded-2xl border-cyan/50 bg-gradient-to-b from-[#161616] to-[#0B0B0B]"
      >
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-lemon" />
            <span className="font-mono text-xs font-semibold tracking-[0.2em] text-white">
              LEMON MUSIC GROUP // PASS
            </span>
          </div>
          <span
            className={`rounded px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${
              isCheckedIn
                ? 'bg-zinc-800 text-zinc-400'
                : 'bg-cyan/15 text-cyan border border-cyan/40'
            }`}
          >
            {isCheckedIn ? 'CHECKED IN' : 'VALID ENTRY'}
          </span>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan">
              {ticket.tier_name || 'GENERAL ADMISSION'}
            </p>
            <h1 className="mt-1 font-sans text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
              {ticket.event_title}
            </h1>
          </div>

          <div className="grid gap-3 font-mono text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-hairline bg-matte p-3">
              <span className="flex items-center gap-1.5 text-[10px] uppercase text-zinc-500">
                <Calendar className="h-3 w-3 text-cyan" />
                DATE
              </span>
              <span className="mt-1 block text-white">{formattedDate}</span>
            </div>
            <div className="rounded-lg border border-hairline bg-matte p-3">
              <span className="flex items-center gap-1.5 text-[10px] uppercase text-zinc-500">
                <MapPin className="h-3 w-3 text-lemon" />
                VENUE
              </span>
              <span className="mt-1 block text-white">
                {ticket.venue_name}, {ticket.city}
              </span>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="relative border-t border-dashed border-zinc-700 pt-6">
            <div className="flex flex-col items-center justify-center rounded-xl border border-hairline bg-matte p-6 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`Scannable QR ticket code ${ticket.ticket_code}`}
                className="h-52 w-52 rounded-lg bg-white p-2.5"
              />
              <p className="mt-4 font-mono text-lg font-bold tracking-[0.2em] text-lemon">
                {ticket.ticket_code}
              </p>
              <p className="mt-1 font-mono text-xs text-silver">
                HOLDER: <span className="text-white">{ticket.attendee_name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleDownloadQr}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-lemon px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-matte hover:shadow-lemon-glow"
            >
              <Download className="h-4 w-4" />
              <span>Download QR Pass (PNG)</span>
            </motion.button>

            <Link
              href={`/dashboard/checkin/${ticket.event_id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-matte px-4 py-3 font-mono text-xs uppercase tracking-wider text-silver hover:border-cyan hover:text-cyan"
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
