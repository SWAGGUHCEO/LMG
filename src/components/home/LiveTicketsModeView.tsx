'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, CheckCircle2 } from 'lucide-react';
import { getAgePolicy } from '@/lib/compliance';
import { formatMoney } from '@/lib/format';
import type { EventDrop } from '@/lib/types';

interface LiveTicketsModeViewProps {
  events: EventDrop[];
  isDemo?: boolean;
}

export function LiveTicketsModeView({ events, isDemo = false }: LiveTicketsModeViewProps) {
  const searchParams = useSearchParams();
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [waitlistDone, setWaitlistDone] = useState(false);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);

  // Allow QA preview of the empty waitlist state ONLY in local demo mode
  const forceEmptyPreview = isDemo && searchParams.get('preview_empty') === '1';
  const visibleEvents = forceEmptyPreview ? [] : events;

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setWaitlistError(null);
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: waitlistEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not subscribe.');
      setWaitlistDone(true);
      setWaitlistEmail('');
    } catch (err) {
      setWaitlistError(err instanceof Error ? err.message : 'Subscription failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      key="tickets-view"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-12 sm:space-y-16"
    >
      {/* Buyer-Only Editorial Header */}
      <section className="max-w-3xl pt-4 sm:pt-10">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
          Live Drops
        </p>
        <h1 className="mt-2 font-sans text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl">
          Upcoming Events.
        </h1>
        <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-white/95 sm:text-lg">
          Limited-capacity sessions, live showcases, and verified QR passes.
        </p>
      </section>

      {/* Active Event Drops OR Sleek Drop Alert Waitlist */}
      <section aria-label="Upcoming Event Drops">
        {visibleEvents.length === 0 ? (
          <div className="lmg-card mx-auto max-w-2xl p-7 sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-pinksoft px-3.5 py-1 font-mono text-[11px] font-bold uppercase text-ink">
              <Bell className="h-3.5 w-3.5 text-pinkbg" />
              Private Drop Alerts
            </div>

            <h2 className="mt-4 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Next Drop Opening Soon
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Get private early access before public ticket waves release. Zero spam — only live
              event drops.
            </p>

            {waitlistDone ? (
              <div className="mt-6 flex items-center gap-2.5 rounded-xl border-2 border-emerald-700 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                <span>You&apos;re on the list. You&apos;ll receive private drop alerts first.</span>
              </div>
            ) : (
              <form
                onSubmit={handleWaitlistSubmit}
                className="mt-6 flex flex-col gap-3 sm:flex-row"
              >
                <input
                  type="email"
                  required
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="Enter your email for private drop alerts"
                  aria-label="Email for private drop alerts"
                  className="flex-1 rounded-full border-2 border-ink/25 bg-white px-5 py-3 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-pinkbg disabled:opacity-60"
                >
                  <span>{submitting ? 'Joining...' : 'Get Drop Alerts'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {waitlistError && (
              <p className="mt-3 text-xs font-semibold text-pinkbg">{waitlistError}</p>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {visibleEvents.slice(0, 12).map((event) => {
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
                      <h2 className="font-sans text-xl font-bold tracking-tight text-ink">
                        {event.title}
                      </h2>
                      <p className="mt-2 font-mono text-xs text-muted">{dateStr}</p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="font-sans text-lg font-bold text-ink">
                          {formatMoney(lowestPrice, event.currency)}
                        </p>
                        {event.pass_fees_to_buyer === false && lowestPrice > 0 && (
                          <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                            No Extra Fees
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      href={`/events/${event.slug}`}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink"
                    >
                      <span>Get Tickets</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Subtle Single Organizer Link */}
      <div className="border-t border-white/25 pt-6 text-center">
        <Link
          href="/host"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 transition-opacity hover:underline"
        >
          <span>Organizing an event? Host on Lemon</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </motion.div>
  );
}
