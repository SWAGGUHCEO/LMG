export type AppMode = 'studio' | 'live';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'organizer' | 'admin';
  stripe_account_id: string | null;
  stripe_onboarding_complete: boolean;
  zero_fee_tickets_remaining: number;
}

export interface StudioInquiryRecord {
  id: string;
  name: string;
  email: string;
  identity_type: string;
  bottleneck: string;
  message: string;
  status: 'new' | 'reviewing' | 'accepted' | 'archived';
  created_at: string;
}

export interface TicketTier {
  id: string;
  event_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  quantity_total: number;
  quantity_sold: number;
  sort_order: number;
  is_active: boolean;
}

export interface EventDrop {
  id: string;
  organizer_id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  event_date: string;
  doors_time: string | null;
  venue_name: string;
  city: string;
  country: string;
  cover_image_url: string | null;
  currency: string;
  min_age: number;
  status: 'draft' | 'published' | 'sold_out' | 'archived';
  featured: boolean;
  ticket_tiers: TicketTier[];
}

export interface OrderRecord {
  id: string;
  event_id: string;
  buyer_name: string;
  buyer_email: string;
  buyer_dob?: string | null;
  stripe_checkout_session_id: string | null;
  subtotal_cents: number;
  platform_fee_cents: number;
  total_cents: number;
  currency: string;
  status: 'pending' | 'paid' | 'refunded' | 'failed';
  created_at: string;
}

export interface TicketRecord {
  id: string;
  order_id: string;
  event_id: string;
  tier_id: string;
  ticket_code: string;
  attendee_name: string;
  attendee_email: string;
  attendee_dob?: string | null;
  status: 'valid' | 'checked_in' | 'cancelled';
  checked_in_at: string | null;
  created_at: string;
  tier_name?: string;
  event_title?: string;
  event_date?: string;
  event_min_age?: number;
  venue_name?: string;
  city?: string;
}

export interface InquiryPrefill {
  identityType?: string;
  bottleneck?: string;
  targetScale?: string;
  diagnosisSummary?: string;
  message?: string;
}

export interface CaseFileItem {
  id: string;
  code: string;
  title: string;
  classification: string;
  readTime: string;
  thesis: string;
  mechanism: string;
  intervention: string;
  outcome: string;
  ctaLabel: string;
}

export interface PsychologyHack {
  id: number;
  code: string;
  theorist: string;
  principle: string;
  insight: string;
  application: string;
}
