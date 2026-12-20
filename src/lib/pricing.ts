/**
 * Single source of truth for Lemon Music Group capacity-based ticketing fees
 * and buyer pass-through calculations (100% client- & server-safe).
 *
 * Rules:
 * - Free tickets (unitPriceCents === 0): €0 / $0
 * - Events with 1–99 total listed paid tickets: flat €1.00 / $1.00 (100 cents) per paid ticket
 * - Events with 100+ total listed paid tickets: 2% per paid ticket from ticket #1
 * - Buyer pass-through (default true): buyer covers platform + payment processing fee
 *   so organizer nets 100% of ticket face value (€0 cost to organizer).
 */

export const VOLUME_CAPACITY_THRESHOLD = 100;
export const STANDARD_FLAT_FEE_CENTS = 100;
export const VOLUME_PERCENT_RATE = 0.02;

// Standard Stripe card processing pass-through rate (2.9% + 30 cents)
const STRIPE_PERCENT_RATE = 0.029;
const STRIPE_FIXED_CENTS = 30;

export type FeeRateTier = 'free' | 'standard_flat' | 'volume_2pct';

export interface CapacityFeeSummary {
  totalPaidCapacity: number;
  tier: FeeRateTier;
  badgeText: string;
  shortLabel: string;
}

export interface OrderFeeBreakdown {
  rateTier: FeeRateTier;
  totalPaidCapacity: number;
  subtotalCents: number;
  perTicketPlatformFeeCents: number;
  platformFeeCents: number;
  processingFeeCents: number;
  buyerServiceFeeCents: number;
  totalBuyerCents: number;
  stripeApplicationFeeCents: number;
  organizerNetBeforeStripeCents: number;
  billableTickets: number;
  passFeesToBuyer: boolean;
  platformFeeLabel: string;
}

export function formatFeeMoney(cents: number, currency = 'EUR'): string {
  if (cents <= 0) return '€0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function calculateTotalPaidCapacity(
  tiers: Array<{ price_cents: number; quantity_total: number; is_active?: boolean }>
): number {
  return tiers.reduce((sum, tier) => {
    if (tier.is_active === false) return sum;
    if (!Number.isFinite(tier.price_cents) || tier.price_cents <= 0) return sum;
    const qty = Number.isFinite(tier.quantity_total) ? Math.max(0, Math.floor(tier.quantity_total)) : 0;
    return sum + qty;
  }, 0);
}

export function getCapacityFeeSummary(totalPaidCapacity: number): CapacityFeeSummary {
  const safeCap = Number.isFinite(totalPaidCapacity) ? Math.max(0, Math.floor(totalPaidCapacity)) : 0;

  if (safeCap <= 0) {
    return {
      totalPaidCapacity: 0,
      tier: 'free',
      badgeText: 'Free Event Rate: €0 / $0 per ticket',
      shortLabel: 'Free Entry',
    };
  }

  if (safeCap >= VOLUME_CAPACITY_THRESHOLD) {
    return {
      totalPaidCapacity: safeCap,
      tier: 'volume_2pct',
      badgeText: '100+ Event Rate Unlocked: 2% per ticket',
      shortLabel: '2% Platform Fee (100+ Rate)',
    };
  }

  return {
    totalPaidCapacity: safeCap,
    tier: 'standard_flat',
    badgeText: 'Standard Rate: €1 / $1 per ticket',
    shortLabel: 'Standard Flat Fee (€1 / $1)',
  };
}

export function calculatePerTicketPlatformFeeCents(params: {
  unitPriceCents: number;
  totalPaidCapacity: number;
}): number {
  const { unitPriceCents, totalPaidCapacity } = params;
  if (!Number.isFinite(unitPriceCents) || unitPriceCents <= 0) {
    return 0;
  }
  if (totalPaidCapacity >= VOLUME_CAPACITY_THRESHOLD) {
    return Math.round(unitPriceCents * VOLUME_PERCENT_RATE);
  }
  return STANDARD_FLAT_FEE_CENTS;
}

export function calculateOrderFeeBreakdown(params: {
  unitPriceCents: number;
  quantity: number;
  totalPaidCapacity: number;
  passFeesToBuyer: boolean;
  zeroFeeTicketsRemaining?: number;
}): OrderFeeBreakdown {
  const unitPriceCents = Math.max(0, Math.round(params.unitPriceCents));
  const quantity = Math.max(0, Math.floor(params.quantity));
  const totalPaidCapacity = Math.max(0, Math.floor(params.totalPaidCapacity));
  const passFeesToBuyer = Boolean(params.passFeesToBuyer);
  const zeroFeeCredits = Math.max(0, Math.floor(params.zeroFeeTicketsRemaining || 0));

  const subtotalCents = unitPriceCents * quantity;

  if (unitPriceCents <= 0 || quantity <= 0) {
    return {
      rateTier: 'free',
      totalPaidCapacity,
      subtotalCents: 0,
      perTicketPlatformFeeCents: 0,
      platformFeeCents: 0,
      processingFeeCents: 0,
      buyerServiceFeeCents: 0,
      totalBuyerCents: 0,
      stripeApplicationFeeCents: 0,
      organizerNetBeforeStripeCents: 0,
      billableTickets: 0,
      passFeesToBuyer,
      platformFeeLabel: 'Free Entry (€0 / $0)',
    };
  }

  const coveredTickets = Math.min(quantity, zeroFeeCredits);
  const billableTickets = Math.max(0, quantity - coveredTickets);
  const rateTier: FeeRateTier =
    totalPaidCapacity >= VOLUME_CAPACITY_THRESHOLD ? 'volume_2pct' : 'standard_flat';

  const rawPerTicket = calculatePerTicketPlatformFeeCents({
    unitPriceCents,
    totalPaidCapacity,
  });

  // When organizer absorbs the fee, never exceed ticket price itself
  const perTicketPlatformFeeCents = passFeesToBuyer
    ? rawPerTicket
    : Math.min(rawPerTicket, unitPriceCents);

  const platformFeeCents = perTicketPlatformFeeCents * billableTickets;

  const platformFeeLabel =
    billableTickets === 0
      ? '0% Fee Credit Applied'
      : rateTier === 'volume_2pct'
        ? 'Platform Fee (2% · 100+ Event Rate)'
        : 'Platform Fee (Standard €1 / $1)';

  if (passFeesToBuyer) {
    // Gross-up Stripe card fee so organizer retains 100% of subtotalCents (€0 cost to organizer)
    const grossTotalCents = Math.ceil(
      (subtotalCents + platformFeeCents + STRIPE_FIXED_CENTS) / (1 - STRIPE_PERCENT_RATE)
    );
    const processingFeeCents = Math.max(0, grossTotalCents - subtotalCents - platformFeeCents);
    const buyerServiceFeeCents = platformFeeCents + processingFeeCents;
    const totalBuyerCents = subtotalCents + buyerServiceFeeCents;
    // In Stripe Destination Charges, platform collects application_fee_amount and pays Stripe's fee out of it
    const stripeApplicationFeeCents = Math.min(buyerServiceFeeCents, Math.max(0, totalBuyerCents - 1));

    return {
      rateTier,
      totalPaidCapacity,
      subtotalCents,
      perTicketPlatformFeeCents,
      platformFeeCents,
      processingFeeCents,
      buyerServiceFeeCents,
      totalBuyerCents,
      stripeApplicationFeeCents,
      organizerNetBeforeStripeCents: subtotalCents,
      billableTickets,
      passFeesToBuyer: true,
      platformFeeLabel,
    };
  }

  // Organizer absorbs fees: buyer pays ticket subtotal only ("No extra fees")
  const stripeApplicationFeeCents = Math.min(platformFeeCents, Math.max(0, subtotalCents - 1));

  return {
    rateTier,
    totalPaidCapacity,
    subtotalCents,
    perTicketPlatformFeeCents,
    platformFeeCents,
    processingFeeCents: 0,
    buyerServiceFeeCents: 0,
    totalBuyerCents: subtotalCents,
    stripeApplicationFeeCents,
    organizerNetBeforeStripeCents: Math.max(0, subtotalCents - platformFeeCents),
    billableTickets,
    passFeesToBuyer: false,
    platformFeeLabel,
  };
}
