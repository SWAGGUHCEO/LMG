import type { EventCountryCode } from './compliance';

export type AppMode = 'studio' | 'live';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'organizer' | 'admin';
  stripe_account_id: string | null;
  stripe_onboarding_complete: boolean;
  stripe_charges_enabled: boolean;
  stripe_payouts_enabled: boolean;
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

export type DistributionDealType =
  | 'Distribution Deal (Royalty Split)'
  | 'Distribution + Creative Direction'
  | 'Paid Brand / Creative Direction';

export interface DistributionApplicationRecord {
  id: string;
  artist_name: string;
  email: string;
  track_url: string;
  profile_url: string;
  deal_type: DistributionDealType;
  pitch: string;
  status: 'new' | 'reviewing' | 'shortlisted' | 'declined';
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

export interface FreeTicketCodeRecord {
  id: string;
  event_id: string;
  code: string;
  percent_off: number;
  max_redemptions: number;
  times_redeemed: number;
  is_active: boolean;
  created_at: string;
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
  country_code: EventCountryCode;
  age_policy_code: string;
  guardian_pass_enabled: boolean;
  max_minors_per_adult: number;
  curfew_time: string | null;
  refund_policy_summary: string | null;
  pass_fees_to_buyer: boolean;
  cover_image_url: string | null;
  currency: string;
  min_age: number;
  status: 'draft' | 'published' | 'sold_out' | 'archived';
  featured: boolean;
  ticket_tiers: TicketTier[];
}

export interface GuardianPassRecord {
  id: string;
  ticket_id: string;
  event_id: string;
  country_code: EventCountryCode;
  minor_full_name: string;
  minor_dob: string;
  minor_address: string;
  parent_full_name: string;
  parent_phone: string;
  parent_email: string | null;
  parent_address: string;
  parent_confirmation_token: string | null;
  parent_confirmed_at: string | null;
  companion_full_name: string;
  companion_dob: string;
  companion_email: string | null;
  companion_ticket_id: string | null;
  companion_ticket_code: string | null;
  companion_ticket_status?: 'valid' | 'checked_in' | 'cancelled' | null;
  companion_checked_in_at?: string | null;
  status: 'pending_parent' | 'parent_confirmed' | 'verified_at_door' | 'revoked';
  created_at: string;
  updated_at: string;
}

export interface OrderRecord {
  id: string;
  event_id: string;
  buyer_name: string;
  buyer_email: string;
  buyer_dob?: string | null;
  is_minor_ticket?: boolean;
  stripe_checkout_session_id: string | null;
  subtotal_cents: number;
  platform_fee_cents: number;
  processing_fee_cents?: number;
  fees_passed_to_buyer?: boolean;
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
  is_minor_ticket?: boolean;
  requires_guardian_pass?: boolean;
  status: 'valid' | 'checked_in' | 'cancelled';
  checked_in_at: string | null;
  created_at: string;
  tier_name?: string;
  event_title?: string;
  event_date?: string;
  event_min_age?: number;
  event_country_code?: EventCountryCode;
  event_age_policy_code?: string;
  event_curfew_time?: string | null;
  event_guardian_pass_enabled?: boolean;
  event_max_minors_per_adult?: number;
  venue_name?: string;
  city?: string;
  guardian_pass?: GuardianPassRecord | null;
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
