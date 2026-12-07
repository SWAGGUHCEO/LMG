'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, Calendar, MapPin, Users, Zap, ShieldCheck } from 'lucide-react';
import { formatMoney } from '@/lib/format';
import type { EventDrop } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';
import { TicketPreviewer } from './TicketPreviewer';

interface LiveTicketsModeViewProps {
  events: EventDrop[];
  isDemo: boolean;
}

export function LiveTicketsModeView({ events, isDemo }: LiveTicketsModeViewProps) {
  const { playSound } = useSystem();

  return (
    <motion.div
      key="live-mode"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-20"
    >
      {/* Hero / Organizer Pitch */}
      <section className="relative overflow-hidden rounded-2xl border border-cyan/30 bg-carbon px-6 py-12 sm:px-10 sm:py-16 lg:px-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em]">
            <span className="inline-flex items-center gap-2 rounded border border-cyan/40 bg-cyan/10 px-2.5 py-1 text-cyan">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan animate-pulse" />
              CONNECT THE WORLD // EVENT TICKETING ENGINE
            </span>
            {isDemo && (
              <span className="rounded border border-hairline bg-matte px-2 py-0.5 text-zinc-400">
                CURATED PREVIEW DROPS
              </span>
            )}
          </div>

          <h1 className="font-sans text-4xl font-semibold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Host Your Event.{' '}
            <span className="text-cyan">Only $1/Ticket.</span>{' '}
            <span className="text-lemon">Keep Up to 98%.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-silver sm:text-lg">
            Stop giving corporate ticketing giants 15–25% of your crowd. Launch streetwear-grade
            event drops with instant Stripe Connect payouts, scannable QR door check-in, and built-in
            scarcity psychology.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-cyan-glow transition-transform active:scale-95 hover:brightness-110"
            >
              <Zap className="h-4 w-4" />
              <span>Launch Your Event Free</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            <a
              href="#live-drops-grid"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-matte px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-cyan/60 hover:text-cyan"
            >
              <span>Explore Live Drops ({events.length})</span>
            </a>
          </div>

          <div className="grid gap-4 border-t border-hairline pt-6 sm:grid-cols-3">
            <div>
              <p className="font-mono text-xs font-semibold text-white">DIRECT STRIPE PAYOUTS</p>
              <p className="mt-1 text-xs text-silver">
                Ticket sales settle straight into your Stripe Express account.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-white">QR DOOR CHECK-IN</p>
              <p className="mt-1 text-xs text-silver">
                Unique cryptographic passes + mobile door scanner included free.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
              <div>
                <p className="font-mono text-xs font-semibold text-white">0€ MONTHLY FEES</p>
                <p className="mt-1 text-xs text-silver">
                  Zero upfront cost. Pay only $1/ticket (or 2%) when you sell.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Event Drops Grid */}
      <section id="live-drops-grid" className="space-y-6" aria-labelledby="drops-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan">
              01 // ACTIVE EVENT DROPS
            </p>
            <h2
              id="drops-heading"
              className="mt-2 font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            >
              Limited-Capacity Releases Around the Globe.
            </h2>
          </div>
          <Link
            href="/dashboard"
            className="font-mono text-xs uppercase tracking-wider text-cyan hover:underline"
          >
            + Create New Drop
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const totalCap = event.ticket_tiers.reduce((acc, t) => acc + t.quantity_total, 0);
            const totalSold = event.ticket_tiers.reduce((acc, t) => acc + t.quantity_sold, 0);
            const remaining = Math.max(0, totalCap - totalSold);
            const pct = totalCap > 0 ? Math.min(100, Math.round((totalSold / totalCap) * 100)) : 0;
            const lowestPrice =
              event.ticket_tiers.length > 0
                ? Math.min(...event.ticket_tiers.map((t) => t.price_cents))
                : 0;

            const dateStr = new Date(event.event_date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <Link
                key={event.id}
                href={`/events/${event.slug}`}
                onClick={() => playSound('click')}
                className="hardware-panel hardware-panel-hover group flex flex-col justify-between overflow-hidden rounded-xl"
              >
                {/* Visual Cover / Neo-Arcade Banner */}
                <div className="relative h-44 overflow-hidden border-b border-hairline bg-gradient-to-br from-[#191919] via-[#0F0F0F] to-[#090909] p-5">
                  {event.cover_image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={event.cover_image_url}
                      alt={event.title}
                      className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="relative flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="rounded border border-cyan/40 bg-matte/85 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan">
                        {event.city}
                      </span>
                      <span className="rounded border border-hairline bg-matte/85 px-2 py-0.5 font-mono text-[10px] text-lemon">
                        FROM {formatMoney(lowestPrice, event.currency)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-sans text-xl font-bold tracking-tight text-white group-hover:text-cyan transition-colors">
                        {event.title}
                      </h3>
                      {event.subtitle && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-silver">{event.subtitle}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details + Capacity Bar */}
                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2 font-mono text-xs text-silver">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-cyan" />
                      <span>
                        {dateStr} {event.doors_time ? `· ${event.doors_time}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-lemon" />
                      <span className="truncate">
                        {event.venue_name}, {event.city}
                      </span>
                    </div>
                  </div>

                  {/* Live Scarcity Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1 text-white">
                        <Users className="h-3 w-3 text-cyan" />
                        {totalSold} confirmed
                      </span>
                      <span className="text-lemon">
                        {remaining === 0 ? 'SOLD OUT' : `${remaining} left`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-matte">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan to-lemon transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-hairline pt-3 font-mono text-xs font-semibold uppercase tracking-wider text-white group-hover:text-cyan">
                    <span>Enter Drop</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* IKEA Effect: Instant Ticket Previewer */}
      <TicketPreviewer />
    </motion.div>
  );
}
