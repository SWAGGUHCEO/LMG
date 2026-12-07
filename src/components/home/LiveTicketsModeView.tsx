'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { formatAgePolicy, formatMoney } from '@/lib/format';
import type { EventDrop } from '@/lib/types';

interface LiveTicketsModeViewProps {
  events: EventDrop[];
}

export function LiveTicketsModeView({ events }: LiveTicketsModeViewProps) {
  return (
    <motion.div
      key="tickets-view"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-16 sm:space-y-24"
    >
      {/* Hero Section */}
      <section className="max-w-4xl pt-6 sm:pt-12">
        <h1 className="font-sans text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[64px]">
          Event Tickets. Keep 98%.
        </h1>

        <p className="mt-6 max-w-2xl text-lg font-medium leading-relaxed text-white/95 sm:text-xl">
          Launch your event drop in minutes with zero platform clutter.
        </p>

        <div className="mt-9">
          <Link
            href="/dashboard?create=1"
            className="inline-flex items-center gap-2.5 rounded-full border-2 border-ink bg-white px-7 py-3.5 text-sm font-semibold text-ink shadow-editorial transition-transform active:translate-y-0.5 hover:bg-pinksoft"
          >
            <span>Create Event</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Main Grid Section: 3 Clean White Event Drop Cards */}
      <section aria-label="Upcoming Event Drops">
        {events.length === 0 ? (
          <div className="lmg-card flex flex-col items-start justify-between gap-5 p-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-sans text-xl font-bold text-ink">No upcoming events live yet.</h2>
              <p className="mt-1 text-sm text-muted">
                Host the next drop on Lemon Music Group with instant Stripe payouts and QR door
                check-in.
              </p>
            </div>
            <Link
              href="/dashboard?create=1"
              className="shrink-0 rounded-full border-2 border-ink bg-pinkbg px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink"
            >
              Create First Event
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {events.slice(0, 12).map((event) => {
              const activeTiers = event.ticket_tiers.filter((t) => t.is_active);
              const lowestPrice =
                activeTiers.length > 0
                  ? Math.min(...activeTiers.map((t) => t.price_cents))
                  : 0;

              const dateStr = new Date(event.event_date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              return (
                <article
                  key={event.id}
                  className="lmg-card lmg-card-interactive flex flex-col overflow-hidden"
                >
                  <div className="relative flex h-44 items-end justify-between border-b-2 border-ink bg-pinksoft p-5">
                    {event.cover_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={event.cover_image_url}
                        alt={event.title}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="font-sans text-4xl font-bold tracking-tighter text-pinkbg/25">
                          {event.city.toUpperCase()}
                        </span>
                      </div>
                    )}
                    <span className="relative rounded-full border border-ink bg-white px-3 py-1 font-mono text-[11px] font-semibold text-ink">
                      {event.city}
                    </span>
                    {event.min_age > 0 && (
                      <span className="relative rounded-full border border-ink bg-ink px-3 py-1 font-mono text-[11px] font-semibold text-white">
                        {formatAgePolicy(event.min_age)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h2 className="font-sans text-xl font-bold tracking-tight text-ink">
                        {event.title}
                      </h2>
                      <p className="mt-2 font-mono text-xs text-muted">{dateStr}</p>
                      <p className="mt-3 font-sans text-lg font-bold text-ink">
                        {formatMoney(lowestPrice, event.currency)}
                      </p>
                    </div>

                    <Link
                      href={`/events/${event.slug}`}
                      className="mt-6 inline-flex w-full items-center justify-center rounded-full border-2 border-ink bg-pinkbg px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink"
                    >
                      Get Ticket
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
