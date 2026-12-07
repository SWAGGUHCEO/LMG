'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, Calendar, MapPin, Users } from 'lucide-react';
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-16 sm:space-y-20"
    >
      {/* Airy Organizer Launchpad Hero */}
      <section className="te-panel rounded-3xl px-6 py-12 sm:px-12 sm:py-16 lg:px-16">
        <div className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-stone">
            <span className="inline-flex items-center gap-2 text-ink">
              <span className="h-2 w-2 rounded-full bg-cobalt animate-pulse" />
              CONNECT THE WORLD · EVENT TICKETING
            </span>
            {isDemo && (
              <span className="rounded-full bg-aluminum px-2.5 py-0.5 text-[10px] text-stone">
                CURATED PREVIEW DROPS
              </span>
            )}
          </div>

          <h1 className="font-sans text-4xl font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-6xl">
            Host your event.{' '}
            <span className="text-cobalt">Only $1/ticket.</span> Keep up to 98%.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-stone sm:text-lg">
            Stop surrendering 15–25% to legacy ticketing platforms. Launch museum-grade event drops
            with direct Stripe Connect payouts, instant QR passes, and mobile door check-in.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-2 rounded-full bg-cobalt px-6 py-3.5 text-sm font-medium text-paper shadow-cobalt-key transition-transform active:scale-95 hover:brightness-110"
            >
              <span>Launch Event Free</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            <a
              href="#live-drops-grid"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-2 rounded-full border border-groove bg-chalk px-5 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <span>Browse Live Drops ({events.length})</span>
            </a>
          </div>

          <div className="grid gap-6 border-t border-groove pt-8 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                01 Direct Stripe Payouts
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone">
                Revenue routes straight to your Stripe Express account automatically.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                02 QR Door Check-In
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone">
                Unique scannable passes + mobile organizer scanner built in.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                03 0€ Upfront
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone">
                No monthly fees. Pay only $1/ticket (or 2%) when you sell.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live Event Drops Grid */}
      <section id="live-drops-grid" className="space-y-6" aria-labelledby="drops-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
              ACTIVE DROPS
            </p>
            <h2
              id="drops-heading"
              className="mt-1.5 font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
            >
              Limited-capacity releases worldwide.
            </h2>
          </div>
          <Link
            href="/dashboard"
            className="font-mono text-xs font-medium uppercase tracking-wider text-cobalt hover:underline"
          >
            + Create Drop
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
                className="te-panel te-panel-hover group flex flex-col justify-between overflow-hidden rounded-2xl"
              >
                {/* Clean Architectural Cover Header */}
                <div className="relative h-44 overflow-hidden border-b border-groove bg-aluminum p-5">
                  {event.cover_image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={event.cover_image_url}
                      alt={event.title}
                      className="absolute inset-0 h-full w-full object-cover opacity-30 transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="relative flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-paper/95 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink shadow-sm">
                        {event.city}
                      </span>
                      <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] font-semibold text-paper">
                        FROM {formatMoney(lowestPrice, event.currency)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-sans text-xl font-semibold tracking-tight text-ink transition-colors group-hover:text-cobalt">
                        {event.title}
                      </h3>
                      {event.subtitle && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-stone">{event.subtitle}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Metadata & Scarcity Bar */}
                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2 font-mono text-xs text-stone">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-cobalt" />
                      <span>
                        {dateStr} {event.doors_time ? `· ${event.doors_time}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-signal" />
                      <span className="truncate">
                        {event.venue_name}, {event.city}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        <Users className="h-3 w-3 text-cobalt" />
                        {totalSold} confirmed
                      </span>
                      <span className="font-semibold text-signal">
                        {remaining === 0 ? 'SOLD OUT' : `${remaining} left`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-aluminum">
                      <div
                        className="h-full rounded-full bg-cobalt transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-groove pt-3 text-xs font-medium text-ink group-hover:text-cobalt">
                    <span>Enter Drop</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Instant Ticket Previewer */}
      <TicketPreviewer />
    </motion.div>
  );
}
