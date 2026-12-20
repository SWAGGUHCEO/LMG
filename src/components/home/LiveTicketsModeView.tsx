'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Banknote, FileCheck2, QrCode, ShieldCheck } from 'lucide-react';
import { getAgePolicy } from '@/lib/compliance';
import { formatMoney } from '@/lib/format';
import type { EventDrop } from '@/lib/types';

interface LiveTicketsModeViewProps {
  events: EventDrop[];
}

const ORGANIZER_PILLARS = [
  {
    code: '01',
    icon: Banknote,
    title: 'Keep Up to 98% · 2–7 Day Payouts',
    body: 'Flat €1/$1 cap or 2% fee per paid ticket. Funds route directly to your verified Stripe Connect Express bank account with zero fund pooling.',
  },
  {
    code: '02',
    icon: QrCode,
    title: 'Editorial Tickets & Door QR Scanner',
    body: 'Instant Pink/White printable PDF tickets with verified government legal names, automatic email delivery, and mobile camera door check-in.',
  },
  {
    code: '03',
    icon: FileCheck2,
    title: 'Global Guardian Pass & German Muttizettel',
    body: 'Built-in § 5 JuSchG Muttizettel and international Parental Consent PDFs with adult companion ticket linking and live door scanner alerts.',
  },
] as const;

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
          Launch your event drop in minutes with direct Stripe Connect payouts, built-in QR door
          check-in, and global minor compliance.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard?create=1"
            className="inline-flex items-center gap-2.5 rounded-full border-2 border-ink bg-white px-7 py-3.5 text-sm font-semibold text-ink shadow-editorial transition-transform active:translate-y-0.5 hover:bg-pinksoft"
          >
            <span>Create Event</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/scanner"
            className="inline-flex items-center gap-2 rounded-full border-2 border-white/85 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-ink"
          >
            <QrCode className="h-4 w-4" />
            <span>Door Scanner</span>
          </Link>
        </div>
      </section>

      {/* Active Event Drops Grid (when live drops exist) */}
      {events.length > 0 && (
        <section aria-label="Upcoming Event Drops" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-white/85">
                Live Drops
              </p>
              <h2 className="mt-1 font-sans text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Upcoming Events
              </h2>
            </div>
            <p className="font-mono text-xs font-medium text-white/90">
              Verified Photo ID · Instant QR Pass
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {events.slice(0, 12).map((event) => {
              const activeTiers = event.ticket_tiers.filter((t) => t.is_active);
              const lowestPrice =
                activeTiers.length > 0
                  ? Math.min(...activeTiers.map((t) => t.price_cents))
                  : 0;
              const policy = getAgePolicy(
                event.country_code,
                event.age_policy_code,
                event.min_age
              );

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
                    <span className="relative rounded-full border border-ink bg-ink px-3 py-1 font-mono text-[11px] font-semibold text-white">
                      {policy.shortBadge}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-sans text-xl font-bold tracking-tight text-ink">
                        {event.title}
                      </h3>
                      <p className="mt-2 font-mono text-xs text-muted">{dateStr}</p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="font-sans text-lg font-bold text-ink">
                          {formatMoney(lowestPrice, event.currency)}
                        </p>
                        {event.guardian_pass_enabled && (
                          <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                            {event.country_code === 'DE' ? 'Muttizettel' : 'Guardian Pass'}
                          </span>
                        )}
                      </div>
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
        </section>
      )}

      {/* Host Your Next Drop — Always visible so TICKETS never shows an empty dead-end */}
      <section aria-label="Host Your Next Drop" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-white/85">
              Organizer Launchpad
            </p>
            <h2 className="mt-1 font-sans text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Host Your Next Drop
            </h2>
          </div>
          <p className="font-mono text-xs font-medium text-white/90">
            DE · AT/CH · UK · US · EU / International
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {ORGANIZER_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article key={pillar.code} className="lmg-card flex flex-col justify-between p-7">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-block rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-semibold text-ink">
                      {pillar.code}
                    </span>
                    <Icon className="h-5 w-5 text-pinkbg" />
                  </div>
                  <h3 className="mt-5 font-sans text-xl font-bold tracking-tight text-ink">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{pillar.body}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="lmg-card flex flex-col items-start justify-between gap-5 p-7 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-pinkbg">
              <ShieldCheck className="h-4 w-4" />
              Compliance &amp; Payout Infrastructure Included
            </p>
            <h3 className="mt-2 font-sans text-2xl font-bold tracking-tight text-ink">
              {events.length === 0
                ? 'Next Drop Calendar Opening Soon — Host Yours Today.'
                : 'Ready to sell tickets under your own brand?'}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Connect Stripe Express once, select your country&apos;s age policy (including German
              § 5 JuSchG Muttizettel and UK/US/EU Guardian Pass), and go live in under 5 minutes.
            </p>
          </div>

          <Link
            href="/dashboard?create=1"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-pinkbg"
          >
            <span>Launch Your Event</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </motion.div>
  );
}
