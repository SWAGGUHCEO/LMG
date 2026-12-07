'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Flame,
  ShieldCheck,
  Minus,
  Plus,
  Lock,
} from 'lucide-react';
import { formatMoney } from '@/lib/format';
import type { EventDrop } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

interface EventDropClientProps {
  event: EventDrop;
  isDemo: boolean;
}

export function EventDropClient({ event, isDemo }: EventDropClientProps) {
  const router = useRouter();
  const { setMode, playSound } = useSystem();

  const availableTiers = event.ticket_tiers.filter((t) => t.is_active);
  const firstAvailable =
    availableTiers.find((t) => t.quantity_sold < t.quantity_total) || availableTiers[0];

  const [selectedTierId, setSelectedTierId] = useState<string>(firstAvailable?.id || '');
  const [quantity, setQuantity] = useState<number>(1);
  const [buyerName, setBuyerName] = useState<string>('');
  const [buyerEmail, setBuyerEmail] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode('live', true);
  }, [setMode]);

  const selectedTier = availableTiers.find((t) => t.id === selectedTierId) || firstAvailable;
  const tierRemaining = selectedTier
    ? Math.max(0, selectedTier.quantity_total - selectedTier.quantity_sold)
    : 0;

  const totalCapacity = event.ticket_tiers.reduce((sum, t) => sum + t.quantity_total, 0);
  const totalSold = event.ticket_tiers.reduce((sum, t) => sum + t.quantity_sold, 0);
  const fillPercent =
    totalCapacity > 0 ? Math.min(100, Math.round((totalSold / totalCapacity) * 100)) : 0;

  const earlyBirdTier = availableTiers[0];
  const earlyBirdRemaining = earlyBirdTier
    ? Math.max(0, earlyBirdTier.quantity_total - earlyBirdTier.quantity_sold)
    : 0;

  const subtotalCents = selectedTier ? selectedTier.price_cents * quantity : 0;
  const maxQty = Math.min(8, Math.max(1, tierRemaining));

  const formattedDate = new Date(event.event_date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedTier || tierRemaining <= 0) {
      setError('Selected tier is currently sold out.');
      return;
    }
    if (!buyerName.trim() || !buyerEmail.trim()) {
      setError('Enter your name and email to issue your QR pass.');
      return;
    }

    setLoading(true);
    playSound('switch_live');

    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          eventSlug: event.slug,
          tierId: selectedTier.id,
          quantity,
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Checkout failed.');
      }

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      if (data.ticketCode) {
        router.push(
          `/tickets/${encodeURIComponent(data.ticketCode)}?name=${encodeURIComponent(
            buyerName.trim()
          )}&tier=${encodeURIComponent(selectedTier.name)}&event=${encodeURIComponent(event.slug)}`
        );
        return;
      }

      throw new Error('Unexpected checkout response.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          onClick={() => playSound('click')}
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Drops
        </Link>

        <span className="rounded border border-cyan/40 bg-cyan/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan">
          {isDemo ? 'DEMO DROP // INSTANT QR PREVIEW' : 'OFFICIAL STRIPE CHECKOUT'}
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Streetwear-Grade Drop Hero & Details */}
        <div className="space-y-6 lg:col-span-7">
          <div className="hardware-panel relative overflow-hidden rounded-2xl border-cyan/30 p-6 sm:p-8">
            {event.cover_image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.cover_image_url}
                alt={event.title}
                className="mb-6 h-64 w-full rounded-xl border border-hairline object-cover"
              />
            )}

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
              <span className="rounded bg-lemon px-2 py-0.5 font-bold text-matte">
                LIMITED DROP
              </span>
              <span className="rounded border border-hairline bg-matte px-2 py-0.5 text-cyan">
                {event.city}, {event.country}
              </span>
              {earlyBirdRemaining > 0 && earlyBirdRemaining <= 20 && (
                <span className="inline-flex items-center gap-1 rounded border border-lemon/50 bg-lemon/10 px-2 py-0.5 text-lemon">
                  <Flame className="h-3 w-3" />
                  Only {earlyBirdRemaining} {earlyBirdTier.name} left
                </span>
              )}
            </div>

            <h1 className="mt-4 font-sans text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {event.title}
            </h1>
            {event.subtitle && <p className="mt-2 text-base text-silver">{event.subtitle}</p>}

            {/* Live Social Proof & Capacity Meter (Cialdini Scarcity + Social Proof) */}
            <div className="mt-6 rounded-xl border border-hairline bg-matte p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-white">
                  <Users className="h-4 w-4 text-cyan" />
                  {totalSold} guests confirmed
                </span>
                <span className="text-lemon font-semibold">
                  {fillPercent}% CLAIMED · {Math.max(0, totalCapacity - totalSold)} REMAINING
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-carbon">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${fillPercent}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] as const }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan to-lemon"
                />
              </div>
            </div>

            {/* Event Specs */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-hairline bg-matte/80 p-4">
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-silver">
                  <Calendar className="h-3.5 w-3.5 text-cyan" />
                  DATE &amp; DOORS
                </span>
                <p className="mt-1.5 font-mono text-sm text-white">{formattedDate}</p>
                {event.doors_time && (
                  <p className="mt-0.5 font-mono text-xs text-silver">Doors {event.doors_time}</p>
                )}
              </div>

              <div className="rounded-lg border border-hairline bg-matte/80 p-4">
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-silver">
                  <MapPin className="h-3.5 w-3.5 text-lemon" />
                  LOCATION
                </span>
                <p className="mt-1.5 font-mono text-sm text-white">{event.venue_name}</p>
                <p className="mt-0.5 font-mono text-xs text-silver">
                  {event.city}, {event.country}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-hairline pt-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">
                DROP BRIEFING
              </p>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-200">
                {event.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Tactile Tier Selection & Instant Stripe Checkout */}
        <div className="lg:col-span-5">
          <div className="hardware-panel sticky top-24 rounded-2xl border-hairline p-6">
            <div className="mb-5 flex items-center justify-between border-b border-hairline pb-4">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan">
                SELECT TICKET TIER
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-silver">
                INSTANT QR DELIVERY
              </span>
            </div>

            <form onSubmit={handleCheckout} className="space-y-5">
              {/* Tier Cards */}
              <div className="space-y-2.5">
                {availableTiers.map((tier) => {
                  const left = Math.max(0, tier.quantity_total - tier.quantity_sold);
                  const soldOut = left === 0;
                  const active = selectedTier?.id === tier.id;

                  return (
                    <button
                      key={tier.id}
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        playSound('click');
                        setSelectedTierId(tier.id);
                        setQuantity(1);
                      }}
                      className={`w-full rounded-xl border p-4 text-left transition-all ${
                        soldOut
                          ? 'cursor-not-allowed border-hairline bg-matte/40 opacity-45'
                          : active
                            ? 'border-cyan bg-cyan/10 shadow-cyan-glow'
                            : 'border-hairline bg-matte hover:border-zinc-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                active ? 'bg-cyan' : 'bg-zinc-600'
                              }`}
                            />
                            <span className="font-sans text-sm font-semibold text-white">
                              {tier.name}
                            </span>
                          </div>
                          {tier.description && (
                            <p className="mt-1 text-xs text-silver">{tier.description}</p>
                          )}
                        </div>
                        <div className="text-right font-mono">
                          <span className="block text-base font-bold text-lemon">
                            {formatMoney(tier.price_cents, event.currency)}
                          </span>
                          <span className="text-[10px] uppercase text-silver">
                            {soldOut ? 'SOLD OUT' : `${left} left`}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quantity Stepper */}
              <div className="flex items-center justify-between rounded-lg border border-hairline bg-matte px-4 py-3">
                <span className="font-mono text-xs uppercase tracking-wider text-silver">
                  QUANTITY
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setQuantity((q) => Math.max(1, q - 1));
                    }}
                    className="rounded border border-hairline bg-carbon p-1.5 text-white hover:border-cyan"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-bold text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setQuantity((q) => Math.min(maxQty, q + 1));
                    }}
                    className="rounded border border-hairline bg-carbon p-1.5 text-white hover:border-cyan"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Attendee Info */}
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                    Attendee Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-cyan focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                    Email for QR Pass
                  </label>
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-cyan focus:outline-none"
                  />
                </div>
              </div>

              {/* Total Summary */}
              <div className="rounded-lg border border-hairline bg-matte p-3.5 font-mono text-xs">
                <div className="flex items-center justify-between text-silver">
                  <span>
                    {quantity} &times; {selectedTier?.name}
                  </span>
                  <span>{formatMoney(subtotalCents, event.currency)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-hairline pt-2 text-sm font-bold text-white">
                  <span>TOTAL DUE</span>
                  <span className="text-lemon">{formatMoney(subtotalCents, event.currency)}</span>
                </div>
              </div>

              {error && (
                <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-400">
                  {error}
                </p>
              )}

              <motion.button
                type="submit"
                disabled={loading || tierRemaining === 0}
                whileTap={{ scale: 0.97 }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-cyan-glow transition-all hover:brightness-110 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {loading
                    ? 'GENERATING CHECKOUT...'
                    : subtotalCents === 0
                      ? 'CLAIM FREE QR TICKET'
                      : `CHECKOUT · ${formatMoney(subtotalCents, event.currency)}`}
                </span>
              </motion.button>

              <p className="flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 text-cyan" />
                Powered by Stripe Connect · Direct to Organizer
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
