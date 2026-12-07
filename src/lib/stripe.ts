import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

function getRawStripeKey(): string {
  return (process.env.STRIPE_LIVE_SECRET_KEY || process.env.STRIPE_SECRET_KEY || '').trim();
}

export function isStripeConfigured(): boolean {
  const key = getRawStripeKey();
  return Boolean(key && !key.includes('sk_test_...'));
}

export function getStripeKeyMode(): 'live' | 'test' | 'unconfigured' {
  const key = getRawStripeKey();
  if (!key || key.includes('sk_test_...')) return 'unconfigured';
  if (key.startsWith('sk_live_') || key.startsWith('rk_live_')) return 'live';
  return 'test';
}

export function getStripe(): Stripe | null {
  if (!isStripeConfigured()) return null;
  if (!stripeInstance) {
    stripeInstance = new Stripe(getRawStripeKey(), {
      typescript: true,
    });
  }
  return stripeInstance;
}

/**
 * Computes Lemon Music Group platform fee (`application_fee_amount` in cents).
 * Supports $1.00 flat fee per ticket (default) or 2% per ticket.
 * Organizers with active 0%-fee unlock credits pay $0 on covered tickets.
 */
export function calculatePlatformFeeCents(params: {
  unitPriceCents: number;
  quantity: number;
  zeroFeeTicketsRemaining?: number;
}): {
  feeCents: number;
  billableTickets: number;
  feeLabel: string;
} {
  const { unitPriceCents, quantity, zeroFeeTicketsRemaining = 0 } = params;
  if (unitPriceCents <= 0 || quantity <= 0) {
    return { feeCents: 0, billableTickets: 0, feeLabel: 'Free Entry' };
  }

  const coveredTickets = Math.min(quantity, Math.max(0, zeroFeeTicketsRemaining));
  const billableTickets = Math.max(0, quantity - coveredTickets);

  if (billableTickets === 0) {
    return {
      feeCents: 0,
      billableTickets: 0,
      feeLabel: '0% Fee Unlocked (First 25 Tickets)',
    };
  }

  const mode = (process.env.LEMON_PLATFORM_FEE_MODE || 'flat').toLowerCase();

  if (mode === 'percent') {
    const perTicketFee = Math.round(unitPriceCents * 0.02);
    return {
      feeCents: perTicketFee * billableTickets,
      billableTickets,
      feeLabel: '2% Lemon Platform Fee',
    };
  }

  // Default: $1.00 flat fee per ticket (capped below ticket subtotal so Stripe never rejects)
  const flatPerTicket = Math.min(100, Math.round(unitPriceCents * 0.2));
  return {
    feeCents: flatPerTicket * billableTickets,
    billableTickets,
    feeLabel: '$1.00 / Ticket Lemon Fee',
  };
}

export function formatMoney(cents: number, currency = 'USD'): string {
  if (cents === 0) return 'FREE';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
