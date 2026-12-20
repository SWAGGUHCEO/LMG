import Stripe from 'stripe';
import { calculateOrderFeeBreakdown, type OrderFeeBreakdown } from './pricing';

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
 * Capacity-based Lemon Music Group fee calculator delegating to `src/lib/pricing.ts`.
 * - 1–99 total paid event capacity: €1 / $1 flat per paid ticket
 * - 100+ total paid event capacity: 2% per paid ticket from ticket #1
 * - Free tickets: €0 / $0
 */
export function calculatePlatformFeeCents(params: {
  unitPriceCents: number;
  quantity: number;
  totalPaidCapacity: number;
  passFeesToBuyer: boolean;
  zeroFeeTicketsRemaining?: number;
}): OrderFeeBreakdown {
  return calculateOrderFeeBreakdown(params);
}

export function formatMoney(cents: number, currency = 'EUR'): string {
  if (cents === 0) return 'FREE';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
