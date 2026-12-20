'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Minus,
  Plus,
  Lock,
  ShieldCheck,
  FileCheck2,
  Scale,
} from 'lucide-react';
import {
  getAgePolicy,
  getCheckoutLegalNotice,
  getCountryConfig,
  getGuardianDocumentTitle,
} from '@/lib/compliance';
import { calculateAgeOnDate, formatMoney } from '@/lib/format';
import {
  calculateOrderFeeBreakdown,
  calculateTotalPaidCapacity,
  formatFeeMoney,
} from '@/lib/pricing';
import type { EventDrop } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

interface EventDropClientProps {
  event: EventDrop;
  isDemo: boolean;
}

export function EventDropClient({ event, isDemo }: EventDropClientProps) {
  const router = useRouter();
  const { setMode } = useSystem();

  const availableTiers = event.ticket_tiers.filter((t) => t.is_active);
  const firstAvailable =
    availableTiers.find((t) => t.quantity_sold < t.quantity_total) || availableTiers[0];

  const [selectedTierId, setSelectedTierId] = useState<string>(firstAvailable?.id || '');
  const [quantity, setQuantity] = useState<number>(1);
  const [buyerFirstName, setBuyerFirstName] = useState<string>('');
  const [buyerLastName, setBuyerLastName] = useState<string>('');
  const [buyerDob, setBuyerDob] = useState<string>('');
  const [buyerEmail, setBuyerEmail] = useState<string>('');
  const [isMinorTicket, setIsMinorTicket] = useState<boolean>(false);
  const [idConfirmed, setIdConfirmed] = useState<boolean>(false);
  const [promoInput, setPromoInput] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; percentOff: number } | null>(
    null
  );
  const [promoStatus, setPromoStatus] = useState<string | null>(null);
  const [checkingPromo, setCheckingPromo] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode('live');
  }, [setMode]);

  const countryConfig = getCountryConfig(event.country_code || event.country);
  const policy = getAgePolicy(event.country_code, event.age_policy_code, event.min_age);
  const legalNotice = getCheckoutLegalNotice(
    event.country_code || event.country,
    event.refund_policy_summary
  );
  const supportsGuardianPass = Boolean(
    event.guardian_pass_enabled || policy.allowMinorWithGuardian
  );
  const guardianDocTitle = getGuardianDocumentTitle();

  const ageOnEventDate = buyerDob ? calculateAgeOnDate(buyerDob, event.event_date) : null;
  const failsAgeCheck =
    policy.minAge > 0 && ageOnEventDate !== null && ageOnEventDate < policy.minAge;
  const isDobUnder18 = ageOnEventDate !== null && ageOnEventDate < 18;
  // Strict policy: any under-18 guest (ages 14–17) MUST have Parental Permission / Digital Guardian Pass
  const guardianMandatoryForDob = supportsGuardianPass && isDobUnder18;

  useEffect(() => {
    if (supportsGuardianPass && isDobUnder18) {
      setIsMinorTicket(true);
    }
  }, [supportsGuardianPass, isDobUnder18]);

  const effectiveMinorFlag = supportsGuardianPass && (isMinorTicket || guardianMandatoryForDob);

  const selectedTier = availableTiers.find((t) => t.id === selectedTierId) || firstAvailable;
  const tierRemaining = selectedTier
    ? Math.max(0, selectedTier.quantity_total - selectedTier.quantity_sold)
    : 0;

  const totalCapacity = event.ticket_tiers.reduce((sum, t) => sum + t.quantity_total, 0);
  const totalSold = event.ticket_tiers.reduce((sum, t) => sum + t.quantity_sold, 0);
  const fillPercent =
    totalCapacity > 0 ? Math.min(100, Math.round((totalSold / totalCapacity) * 100)) : 0;

  const rawSubtotalCents = selectedTier ? selectedTier.price_cents * quantity : 0;
  const effectiveUnitPriceCents =
    appliedPromo && rawSubtotalCents > 0
      ? appliedPromo.percentOff >= 100
        ? 0
        : Math.max(
            Math.ceil(50 / quantity),
            Math.round(((selectedTier?.price_cents || 0) * (100 - appliedPromo.percentOff)) / 100)
          )
      : selectedTier?.price_cents || 0;
  const subtotalCents = effectiveUnitPriceCents * quantity;
  const totalPaidCapacity = calculateTotalPaidCapacity(event.ticket_tiers);
  const passFeesToBuyer = event.pass_fees_to_buyer !== false;
  const feeBreakdown = calculateOrderFeeBreakdown({
    unitPriceCents: effectiveUnitPriceCents,
    quantity,
    totalPaidCapacity,
    passFeesToBuyer,
  });
  const maxQty = Math.min(8, Math.max(1, tierRemaining));

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setCheckingPromo(true);
    setPromoStatus(null);
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, eventId: event.id, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedPromo(null);
        setPromoStatus(data.error || 'Invalid access code.');
        return;
      }
      setAppliedPromo({ code: data.code, percentOff: data.percentOff });
      setPromoStatus(
        data.percentOff === 100
          ? `${data.code} applied — FREE ticket unlocked (${data.remainingUses} left).`
          : `${data.code} applied — ${data.percentOff}% off.`
      );
    } catch {
      setPromoStatus('Could not verify code.');
    } finally {
      setCheckingPromo(false);
    }
  };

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
      setError('Selected tier is sold out.');
      return;
    }
    if (buyerFirstName.trim().length < 2 || buyerLastName.trim().length < 2) {
      setError('Enter your exact legal first and last name as shown on your government ID.');
      return;
    }
    if (!buyerDob) {
      setError('Enter your date of birth for door ID verification.');
      return;
    }
    if (failsAgeCheck) {
      setError(
        `Admission policy (${policy.label}): Attendees must be at least ${policy.minAge} years old on the event date.`
      );
      return;
    }
    if (!buyerEmail.trim()) {
      setError('Enter your email to receive your QR ticket.');
      return;
    }
    if (!idConfirmed) {
      setError('Confirm that your legal name matches your valid government photo ID.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          eventSlug: event.slug,
          tierId: selectedTier.id,
          quantity,
          buyerFirstName: buyerFirstName.trim(),
          buyerLastName: buyerLastName.trim(),
          buyerDob,
          buyerEmail: buyerEmail.trim(),
          idConfirmed: true,
          isMinorTicket: effectiveMinorFlag,
          promoCode: appliedPromo?.code || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed.');

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      if (data.ticketCode) {
        if (data.orderId && !data.demo) {
          router.push(
            `/tickets/${encodeURIComponent(data.ticketCode)}?order_id=${encodeURIComponent(
              data.orderId
            )}`
          );
          return;
        }
        const legalName = `${buyerFirstName.trim()} ${buyerLastName.trim()}`;
        router.push(
          `/tickets/${encodeURIComponent(data.ticketCode)}?name=${encodeURIComponent(
            legalName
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
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        {isDemo && (
          <span className="rounded-full border border-ink bg-white px-3 py-1 font-mono text-[10px] font-semibold uppercase text-ink">
            Preview Event
          </span>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Event Details White Card */}
        <div className="lmg-card overflow-hidden p-6 sm:p-8 lg:col-span-7">
          {event.cover_image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.cover_image_url}
              alt={event.title}
              className="mb-6 h-64 w-full rounded-xl border-2 border-ink object-cover"
            />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-semibold text-ink">
              {event.city}, {event.country}
            </span>
            <span className="rounded-full bg-ink px-3 py-1 font-mono text-xs font-semibold text-white">
              {policy.shortBadge}
            </span>
            <span className="rounded-full border border-ink/20 bg-white px-3 py-1 font-mono text-xs font-semibold text-ink">
              Photo ID Required
            </span>
            <span className="rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-semibold text-ink">
              {totalSold} attending
            </span>
          </div>

          <h1 className="mt-4 font-sans text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {event.title}
          </h1>
          {event.subtitle && <p className="mt-2 text-base text-muted">{event.subtitle}</p>}

          {/* Localized Admission & Guardian Compliance Box */}
          <div className="mt-5 rounded-xl border-2 border-ink/15 bg-pinksoft/45 p-4">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-ink">
              Admission Rule · {countryConfig.label}
            </p>
            <p className="mt-1 text-xs font-semibold text-ink">{policy.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{policy.description}</p>
          </div>

          {/* Capacity Bar */}
          <div className="mt-5 rounded-xl bg-pinksoft p-4">
            <div className="flex items-center justify-between font-mono text-xs font-semibold text-ink">
              <span>{fillPercent}% claimed</span>
              <span>{Math.max(0, totalCapacity - totalSold)} tickets left</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-pinkbg"
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-ink/15 p-4">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Calendar className="h-4 w-4 text-pinkbg" />
                Date
              </span>
              <p className="mt-1 font-sans text-sm font-bold text-ink">{formattedDate}</p>
              {event.doors_time && <p className="text-xs text-muted">Doors {event.doors_time}</p>}
            </div>

            <div className="rounded-xl border border-ink/15 p-4">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                <MapPin className="h-4 w-4 text-pinkbg" />
                Venue
              </span>
              <p className="mt-1 font-sans text-sm font-bold text-ink">{event.venue_name}</p>
              <p className="text-xs text-muted">
                {event.city}, {event.country}
              </p>
            </div>
          </div>

          <p className="mt-6 border-t border-ink/10 pt-6 text-sm leading-relaxed text-ink">
            {event.description}
          </p>
        </div>

        {/* Right: Ticket Selector White Card */}
        <div className="lg:col-span-5">
          <div className="lmg-card sticky top-24 p-6">
            <h2 className="font-sans text-xl font-bold text-ink">Select Ticket</h2>

            <form onSubmit={handleCheckout} className="mt-5 space-y-4">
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
                        setSelectedTierId(tier.id);
                        setQuantity(1);
                      }}
                      className={`w-full rounded-xl border-2 p-4 text-left transition-colors ${
                        soldOut
                          ? 'cursor-not-allowed border-ink/10 opacity-45'
                          : active
                            ? 'border-ink bg-pinksoft'
                            : 'border-ink/15 bg-white hover:border-ink/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-sans text-sm font-bold text-ink">{tier.name}</span>
                          {tier.description && (
                            <p className="mt-0.5 text-xs text-muted">{tier.description}</p>
                          )}
                        </div>
                        <div className="text-right font-mono">
                          <span className="block text-sm font-bold text-ink">
                            {formatMoney(tier.price_cents, event.currency)}
                          </span>
                          <span className="text-[10px] text-muted">
                            {soldOut ? 'Sold Out' : `${left} left`}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quantity */}
              <div className="flex items-center justify-between rounded-xl border border-ink/15 px-4 py-3">
                <span className="text-xs font-semibold text-ink">Quantity</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="rounded-full border border-ink p-1 text-ink hover:bg-pinksoft"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-bold text-ink">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="rounded-full border border-ink p-1 text-ink hover:bg-pinksoft"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Government ID & Age Verification Notice */}
              <div className="rounded-xl border border-ink/20 bg-pinksoft/60 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-pinkbg" />
                  Government ID Check at Entry ({policy.shortBadge})
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Enter your exact legal name and date of birth as printed on your official photo ID
                  (Passport / ID Card / Driver&apos;s License).
                </p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    minLength={2}
                    autoComplete="given-name"
                    value={buyerFirstName}
                    onChange={(e) => setBuyerFirstName(e.target.value)}
                    placeholder="Legal first name"
                    className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    minLength={2}
                    autoComplete="family-name"
                    value={buyerLastName}
                    onChange={(e) => setBuyerLastName(e.target.value)}
                    placeholder="Legal last name"
                    className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted">
                    Date of Birth (for ID{policy.minAge > 0 ? ` & ${policy.minAge}+` : ''} check)
                  </label>
                  <input
                    type="date"
                    required
                    value={buyerDob}
                    onChange={(e) => setBuyerDob(e.target.value)}
                    className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
                  />
                </div>

                {failsAgeCheck && (
                  <p className="rounded-xl border border-ink bg-pinksoft px-3 py-2 text-xs font-semibold text-ink">
                    This event requires attendees to be at least {policy.minAge} on the event date (
                    {policy.label}).
                  </p>
                )}

                {/* Strict Parental Permission Notice & Toggle for Ages 14–17 */}
                {supportsGuardianPass && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border-2 border-ink bg-pinksoft/55 p-3 text-xs text-ink">
                    <input
                      type="checkbox"
                      checked={effectiveMinorFlag}
                      disabled={guardianMandatoryForDob}
                      onChange={(e) => setIsMinorTicket(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-pinkbg"
                    />
                    <span>
                      <span className="flex items-center gap-1 font-bold text-ink">
                        <FileCheck2 className="h-3.5 w-3.5 text-pinkbg" />
                        {guardianMandatoryForDob
                          ? 'Parental Permission REQUIRED (Under 18 / Ages 14–17)'
                          : 'Ticket holder is under 18 (Parental Permission required for ages 14–17)'}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted">
                        Attendees aged 14–17 are ONLY admitted with signed Parental Permission (
                        {guardianDocTitle}) and a linked {policy.adultAge}+ adult companion ticket.
                      </span>
                    </span>
                  </label>
                )}

                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="Email for QR ticket"
                  className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                />

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink/15 p-3 text-xs text-ink">
                  <input
                    type="checkbox"
                    required
                    checked={idConfirmed}
                    onChange={(e) => setIdConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-pinkbg"
                  />
                  <span>
                    I confirm this is my exact government legal name matching my valid photo ID for
                    door check{policy.minAge > 0 ? `, and I meet the ${policy.minAge}+ admission rule.` : '.'}
                  </span>
                </label>
              </div>

              {rawSubtotalCents > 0 && (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Free ticket or discount code (optional)"
                      className="flex-1 rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2 font-mono text-xs uppercase text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={checkingPromo || !promoInput.trim()}
                      onClick={handleApplyPromo}
                      className="rounded-xl border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-pinksoft disabled:opacity-50"
                    >
                      {checkingPromo ? '...' : 'Apply'}
                    </button>
                  </div>
                  {promoStatus && (
                    <p className="text-[11px] font-semibold text-pinkbg">{promoStatus}</p>
                  )}
                </div>
              )}

              {/* Transparent Fee & Total Breakdown */}
              <div className="space-y-1.5 border-t border-ink/10 pt-3 text-xs">
                <div className="flex items-center justify-between text-ink">
                  <span>
                    Tickets ({quantity} × {formatMoney(effectiveUnitPriceCents, event.currency)})
                  </span>
                  <span className="flex items-center gap-2 font-mono font-semibold">
                    {appliedPromo && rawSubtotalCents > subtotalCents && (
                      <span className="font-normal text-muted line-through">
                        {formatMoney(rawSubtotalCents, event.currency)}
                      </span>
                    )}
                    <span>{formatMoney(subtotalCents, event.currency)}</span>
                  </span>
                </div>

                {subtotalCents > 0 &&
                  (passFeesToBuyer ? (
                    <>
                      <div className="flex items-center justify-between text-muted">
                        <span>{feeBreakdown.platformFeeLabel}</span>
                        <span className="font-mono font-semibold text-ink">
                          {formatFeeMoney(feeBreakdown.platformFeeCents, event.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-muted">
                        <span>Payment Processing (Stripe)</span>
                        <span className="font-mono font-semibold text-ink">
                          {formatFeeMoney(feeBreakdown.processingFeeCents, event.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-pinksoft/55 px-2.5 py-1.5 font-semibold text-ink">
                        <span>Service Fee Total</span>
                        <span className="font-mono">
                          {formatFeeMoney(feeBreakdown.buyerServiceFeeCents, event.currency)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between rounded-lg bg-pinksoft/55 px-2.5 py-1.5 font-semibold text-ink">
                      <span>Service Fee</span>
                      <span className="font-mono text-pinkbg">No extra fees</span>
                    </div>
                  ))}

                <div className="flex items-center justify-between border-t border-ink/10 pt-2.5 font-sans text-base font-bold text-ink">
                  <span>Total</span>
                  <span>{formatMoney(feeBreakdown.totalBuyerCents, event.currency)}</span>
                </div>
              </div>

              {/* Mandatory Region-Aware Legal Notice directly above payment button */}
              <div className="rounded-xl border border-ink/25 bg-zinc-50 p-3 text-[11px] leading-relaxed text-ink">
                <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-ink">
                  <Scale className="h-3.5 w-3.5 shrink-0 text-pinkbg" />
                  {legalNotice.title}
                </p>
                <p className="mt-1 text-muted">{legalNotice.body}</p>
                {legalNotice.organizerRefundNote && (
                  <p className="mt-1 font-medium text-ink">
                    Organizer note: {legalNotice.organizerRefundNote}
                  </p>
                )}
              </div>

              {error && (
                <p className="rounded-xl bg-pinksoft px-3 py-2 text-xs font-medium text-ink">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || tierRemaining === 0 || failsAgeCheck}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-ink disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {loading
                    ? 'Processing...'
                    : feeBreakdown.totalBuyerCents === 0
                      ? 'Claim Free Ticket'
                      : `Get Ticket · ${formatMoney(feeBreakdown.totalBuyerCents, event.currency)}`}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
