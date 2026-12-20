import type { CaseFileItem, EventDrop, PsychologyHack, TicketRecord } from './types';

export const CASE_FILES: CaseFileItem[] = [
  {
    id: 'file-01',
    code: 'FILE 01',
    title: 'Why 90% of Brands Are Forgettable',
    classification: 'CREATIVE DIRECTION // PERCEPTION AUDIT',
    readTime: '45 SEC READ',
    thesis:
      'Most artists and companies confuse "looking professional" with having an identity. Clean templates make you invisible inside a 0.4-second scroll window.',
    mechanism:
      'Von Restorff Isolation Effect: human memory exclusively encodes stimuli that break category expectations while remaining instantly legible.',
    intervention:
      'We strip generic category tropes and lock typography, pacing, sonic signature, and visual restraint into one unmistakable world.',
    outcome: 'Instant recognition before your audience reads a single caption.',
    ctaLabel: 'Audit My Brand Signal',
  },
  {
    id: 'file-02',
    code: 'FILE 02',
    title: 'Executive Production as Cultural Architecture',
    classification: 'EXECUTIVE PRODUCTION // WORLD-BUILDING',
    readTime: '50 SEC READ',
    thesis:
      'A single great song, film, or product launch fades in 72 hours. Cultural icons engineer connected artifacts where every release multiplies the status of the last.',
    mechanism:
      'Coherence Fluency (Kahneman): when visuals, audio frequency, and rollout narrative align tightly, the brain interprets fluency as authority and truth.',
    intervention:
      'End-to-end executive production spanning sonic direction, visual systems, campaign films, and physical event drops.',
    outcome: 'Compounding cultural equity instead of starting from zero every launch.',
    ctaLabel: 'Architect My Next Release',
  },
  {
    id: 'file-03',
    code: 'FILE 03',
    title: 'Engineering Desire via Brand Psychology',
    classification: 'BRAND PSYCHOLOGY // CONVERSION ARCHITECTURE',
    readTime: '40 SEC READ',
    thesis:
      'High-status brands never beg for conversions. They design curiosity gaps, calibrated scarcity, and micro-commitments that make buyers lean forward voluntarily.',
    mechanism:
      'Loewenstein Information Gap + Cialdini Scarcity & Authority: perceived value rises exponentially when access feels earned rather than pushed.',
    intervention:
      'We redesign landing experiences, positioning copy, pricing tiers, and interactive touchpoints around measurable behavioral triggers.',
    outcome: 'Higher pricing power, stronger retention, and inbound clients pre-sold on your taste.',
    ctaLabel: 'Engineer My Positioning',
  },
];

export const PSYCHOLOGY_HACKS: PsychologyHack[] = [
  {
    id: 1,
    code: 'PSY-01 // CIALDINI',
    theorist: 'Robert Cialdini',
    principle: 'Calibrated Scarcity',
    insight:
      'People assign 2–3x higher perceived value to identical offers when availability is transparently capped and reason-backed.',
    application:
      'Cap active client slots or early-bird drop tiers visibly—never fake countdown timers.',
  },
  {
    id: 2,
    code: 'PSY-02 // KAHNEMAN',
    theorist: 'Daniel Kahneman',
    principle: 'Cognitive Ease = Trust',
    insight:
      'System 1 equates clean contrast, legible rhythm, and effortless clarity with truthfulness and high status.',
    application:
      'Cut 40% of your homepage copy. Every unnecessary word acts like a hidden tax on authority.',
  },
  {
    id: 3,
    code: 'PSY-03 // LOEWENSTEIN',
    theorist: 'George Loewenstein',
    principle: 'Information Gap Theory',
    insight:
      'Curiosity is a mild psychological itch triggered when people notice a sharp gap between what they know and what they want to know.',
    application:
      'Name services like classified case files instead of generic feature lists to pull visitors deeper.',
  },
  {
    id: 4,
    code: 'PSY-04 // ZEIGARNIK',
    theorist: 'Bluma Zeigarnik',
    principle: 'Incomplete Loop Tension',
    insight:
      'The human brain remembers unfinished tasks nearly twice as strongly as completed ones—and instinctively seeks closure.',
    application:
      'Show visitors a live progress meter (e.g., 25% explored) with a tangible unlock waiting at 100%.',
  },
  {
    id: 5,
    code: 'PSY-05 // VON RESTORFF',
    theorist: 'Hedwig von Restorff',
    principle: 'The Isolation Effect',
    insight:
      'Inside a monochrome environment, one surgical accent color commands 100% of visual saccades and memory encoding.',
    application:
      'Keep 95% of your canvas matte black & white; deploy your signature accent strictly on actions that matter.',
  },
  {
    id: 6,
    code: 'PSY-06 // NORTON & ARIELY',
    theorist: 'Michael Norton & Dan Ariely',
    principle: 'The IKEA Effect',
    insight:
      'Users disproportionately value outcomes they helped assemble—even after just 15 seconds of interactive input.',
    application:
      'Let prospects build a live ticket preview or run a 3-click diagnostic before showing the checkout or inquiry form.',
  },
  {
    id: 7,
    code: 'PSY-07 // CIALDINI',
    theorist: 'Robert Cialdini',
    principle: 'Pre-Suasion Framing',
    insight:
      'What appears in the first 3 seconds before an ask determines how receptive the mind is to the offer that follows.',
    application:
      'Open with an undeniable industry truth before introducing your studio name or pricing.',
  },
  {
    id: 8,
    code: 'PSY-08 // KAHNEMAN',
    theorist: 'Daniel Kahneman',
    principle: 'Loss Aversion (2:1 Ratio)',
    insight:
      'The pain of losing attention, momentum, or cultural relevance hurts roughly twice as strongly as the pleasure of an equal gain.',
    application:
      'Show the compounding cost of blending in for another quarter—not just vague future promises.',
  },
  {
    id: 9,
    code: 'PSY-09 // SKINNER',
    theorist: 'B.F. Skinner',
    principle: 'Variable Ratio Rewards',
    insight:
      'Unpredictable, high-value micro-discoveries sustain dopamine and engagement far longer than static walls of text.',
    application:
      'Embed one tactile discovery terminal where every press delivers an unexpected, immediately usable insight.',
  },
  {
    id: 10,
    code: 'PSY-10 // PRATKANIS',
    theorist: 'Anthony Pratkanis',
    principle: 'Reverse Framing & Selectivity',
    insight:
      'Qualifying the buyer ("We only take a few projects at a time") flips status dynamics from pitching to auditioning.',
    application:
      'Replace "Contact Us Today!" with a structured application that asks where the prospect is genuinely stuck.',
  },
];

export const DIAGNOSTIC_OPTIONS = {
  identityTypes: [
    'Artist / Music Project',
    'Consumer / Fashion Brand',
    'Tech / Cultural Venture',
    'Event / Nightlife Collective',
  ],
  bottlenecks: [
    'Blending in — low instant recognition',
    'Sound, visuals & story feel disconnected',
    'Competing on price instead of status',
    'Launch hype dies after 48 hours',
  ],
  targetScales: [
    'Breakout Cultural Moment',
    'High-Ticket Global Positioning',
    'Sold-Out Community & Drops',
  ],
} as const;

export function generateBrandDiagnosis(
  identityType: string,
  bottleneck: string,
  targetScale: string
): {
  code: string;
  headline: string;
  points: [string, string, string];
  summary: string;
} {
  const bottleneckMap: Record<string, { headline: string; p1: string; p2: string }> = {
    'Blending in — low instant recognition': {
      headline: 'SIGNAL COLLISION — High craft trapped inside safe category packaging.',
      p1: 'Eliminate generic visual tropes and establish one unmistakable signature code (color, sonic texture, and framing) recognizable in 0.4 seconds.',
      p2: 'Deploy a sharp pattern-interrupt homepage and rollout teaser engineered around the Von Restorff isolation effect.',
    },
    'Sound, visuals & story feel disconnected': {
      headline: 'FRAGMENTED WORLD — Talent leaks authority when touchpoints contradict.',
      p1: 'Unify executive production, artwork direction, and narrative language into a single locked Creative Bible before your next drop.',
      p2: 'Build a repeatable sonic + visual cadence so every post, record, and live appearance reinforces the exact same mythology.',
    },
    'Competing on price instead of status': {
      headline: 'AUTHORITY DEFICIT — Your identity invites comparison instead of conviction.',
      p1: 'Reposition your brand around cultural scarcity and reverse-framed selectivity so clients apply to enter your world.',
      p2: 'Upgrade aesthetic restraint and tactile digital touchpoints—high-status perception eliminates price objections before the first call.',
    },
    'Launch hype dies after 48 hours': {
      headline: 'EPISODIC MOMENTUM — Spikes without an ecosystem to capture gravity.',
      p1: 'Architect a multi-phase narrative arc pairing curiosity gaps with real-world physical drops or live experiences.',
      p2: 'Build owned audience loops (interactive drops, VIP passes, uncut perspective content) that compound between major releases.',
    },
  };

  const match =
    bottleneckMap[bottleneck] || bottleneckMap['Blending in — low instant recognition'];

  const scalePointMap: Record<string, string> = {
    'Breakout Cultural Moment': `90-Day Sprint for ${identityType}: ship one high-contrast flagship artifact engineered to own feeds and press cycles.`,
    'High-Ticket Global Positioning': `Global Architecture for ${identityType}: lock executive creative direction and behavioral conversion flow built for premium international buyers.`,
    'Sold-Out Community & Drops': `Drop Engine for ${identityType}: pair Neo-Arcade scarcity drops and physical Lemon Live events to turn passive followers into die-hard collectors.`,
  };

  const p3 =
    scalePointMap[targetScale] ||
    `Direct 1-on-1 Lemon Studio blueprint tailored to scale ${identityType} cleanly.`;

  return {
    code: 'DIAG // LMG-3X',
    headline: match.headline,
    points: [match.p1, match.p2, p3],
    summary: `[${identityType}] Bottleneck: ${bottleneck} | Target: ${targetScale} -> ${match.headline}`,
  };
}

export const DEMO_EVENTS: EventDrop[] = [
  {
    id: 'demo-evt-berlin',
    organizer_id: 'demo-org',
    slug: 'berlin-frequency-01',
    title: 'FREQUENCY 01 // BERLIN',
    subtitle: 'Warehouse Sonic Architecture & Late-Night Showcase',
    description:
      'An intimate, phone-minimal audiovisual session engineered by Lemon Music Group & V3ctR. Custom quadraphonic sound system, raw industrial acoustics, and unreleased live sets. Exact warehouse coordinates unlock inside your QR pass 6 hours before doors.',
    event_date: '2026-12-19T22:00:00.000Z',
    doors_time: '22:00 CET',
    venue_name: 'Kraftwerk Sub-Hall (Secret Sector)',
    city: 'Berlin',
    country: 'Germany',
    country_code: 'DE',
    age_policy_code: 'de_16_curfew_muttizettel',
    guardian_pass_enabled: true,
    max_minors_per_adult: 2,
    curfew_time: '24:00',
    refund_policy_summary: null,
    cover_image_url: null,
    currency: 'EUR',
    min_age: 16,
    status: 'published',
    featured: true,
    ticket_tiers: [
      {
        id: 'tier-berlin-eb',
        event_id: 'demo-evt-berlin',
        name: 'Early-Bird Access',
        description: 'Priority entry before midnight + digital drop pass.',
        price_cents: 2900,
        quantity_total: 80,
        quantity_sold: 73,
        sort_order: 0,
        is_active: true,
      },
      {
        id: 'tier-berlin-ga',
        event_id: 'demo-evt-berlin',
        name: 'General Admission // Wave 02',
        description: 'Full night entry with scannable Neo-Arcade pass.',
        price_cents: 4500,
        quantity_total: 150,
        quantity_sold: 98,
        sort_order: 1,
        is_active: true,
      },
      {
        id: 'tier-berlin-vip',
        event_id: 'demo-evt-berlin',
        name: 'Backstage / Studio Lounge',
        description: 'Express lane, artist lounge access, and limited V3ctR print.',
        price_cents: 9500,
        quantity_total: 30,
        quantity_sold: 24,
        sort_order: 2,
        is_active: true,
      },
    ],
  },
  {
    id: 'demo-evt-london',
    organizer_id: 'demo-org',
    slug: 'london-signal-04',
    title: 'SIGNAL 04 // LONDON',
    subtitle: 'Brand Psychology Live Salon + Listening Session',
    description:
      'Founders, creative directors, and independent artists in one room. Uncut live teardowns on brand gravity followed by an analog vinyl & modular synth set in East London.',
    event_date: '2027-01-16T19:30:00.000Z',
    doors_time: '19:30 GMT',
    venue_name: 'Shoreditch Foundry Studio 02',
    city: 'London',
    country: 'United Kingdom',
    country_code: 'UK',
    age_policy_code: 'uk_14_accompanied_u16',
    guardian_pass_enabled: true,
    max_minors_per_adult: 2,
    curfew_time: null,
    refund_policy_summary: 'Full refund if event is cancelled or rescheduled.',
    cover_image_url: null,
    currency: 'GBP',
    min_age: 14,
    status: 'published',
    featured: true,
    ticket_tiers: [
      {
        id: 'tier-london-eb',
        event_id: 'demo-evt-london',
        name: 'Early-Bird Salon Pass',
        description: 'Seated teardown session + after-hours listening access.',
        price_cents: 3500,
        quantity_total: 50,
        quantity_sold: 44,
        sort_order: 0,
        is_active: true,
      },
      {
        id: 'tier-london-ga',
        event_id: 'demo-evt-london',
        name: 'Standard Pass',
        description: 'Full evening salon & live sound showcase.',
        price_cents: 5500,
        quantity_total: 70,
        quantity_sold: 38,
        sort_order: 1,
        is_active: true,
      },
    ],
  },
  {
    id: 'demo-evt-tokyo',
    organizer_id: 'demo-org',
    slug: 'tokyo-afterhours-09',
    title: 'AFTERHOURS 09 // TOKYO',
    subtitle: 'Connect the World — Shibuya Sonic Pop-Up',
    description:
      'Limited-capacity Tokyo showcase fusing experimental electronic sound design, capsule streetwear exhibition, and direct artist-to-community connection.',
    event_date: '2027-02-06T21:00:00.000Z',
    doors_time: '21:00 JST',
    venue_name: 'Aoyama Underground Vault',
    city: 'New York',
    country: 'United States',
    country_code: 'US',
    age_policy_code: 'us_21_only',
    guardian_pass_enabled: false,
    max_minors_per_adult: 1,
    curfew_time: null,
    refund_policy_summary: 'All sales final unless cancelled or rescheduled.',
    cover_image_url: null,
    currency: 'USD',
    min_age: 21,
    status: 'published',
    featured: false,
    ticket_tiers: [
      {
        id: 'tier-tokyo-eb',
        event_id: 'demo-evt-tokyo',
        name: 'Early-Bird Drop',
        description: 'Guaranteed entry + first look at capsule showcase.',
        price_cents: 3200,
        quantity_total: 60,
        quantity_sold: 51,
        sort_order: 0,
        is_active: true,
      },
      {
        id: 'tier-tokyo-ga',
        event_id: 'demo-evt-tokyo',
        name: 'General Drop',
        description: 'All-access floor pass.',
        price_cents: 4800,
        quantity_total: 90,
        quantity_sold: 41,
        sort_order: 1,
        is_active: true,
      },
    ],
  },
];

export const DEMO_TICKETS: TicketRecord[] = [
  {
    id: 'demo-tkt-1',
    order_id: 'demo-ord-1',
    event_id: 'demo-evt-berlin',
    tier_id: 'tier-berlin-eb',
    ticket_code: 'LMG-8K4X-92QP',
    attendee_name: 'Elena Vance',
    attendee_email: 'elena@vancestudio.co',
    attendee_dob: '2009-05-14',
    is_minor_ticket: true,
    requires_guardian_pass: true,
    status: 'valid',
    checked_in_at: null,
    created_at: '2026-12-06T12:15:00.000Z',
    tier_name: 'Early-Bird Access',
    event_title: 'FREQUENCY 01 // BERLIN',
    event_date: '2026-12-19T22:00:00.000Z',
    event_min_age: 16,
    event_country_code: 'DE',
    event_age_policy_code: 'de_16_curfew_muttizettel',
    event_curfew_time: '24:00',
    event_guardian_pass_enabled: true,
    event_max_minors_per_adult: 2,
    venue_name: 'Kraftwerk Sub-Hall (Secret Sector)',
    city: 'Berlin',
    guardian_pass: {
      id: 'demo-gp-1',
      ticket_id: 'demo-tkt-1',
      event_id: 'demo-evt-berlin',
      country_code: 'DE',
      minor_full_name: 'Elena Vance',
      minor_dob: '2009-05-14',
      minor_address: 'Torstraße 112, 10119 Berlin',
      parent_full_name: 'Claudia Vance',
      parent_phone: '+49 170 5550199',
      parent_email: 'claudia@vancestudio.co',
      parent_address: 'Torstraße 112, 10119 Berlin',
      parent_confirmation_token: 'demo-confirm-token-01',
      parent_confirmed_at: '2026-12-07T14:20:00.000Z',
      companion_full_name: 'Marcus Solis',
      companion_dob: '1999-03-22',
      companion_email: 'marcus@solis.audio',
      companion_ticket_id: 'demo-tkt-2',
      companion_ticket_code: 'LMG-4R7M-V3CT',
      companion_ticket_status: 'checked_in',
      companion_checked_in_at: '2026-12-06T22:14:00.000Z',
      status: 'parent_confirmed',
      created_at: '2026-12-07T14:00:00.000Z',
      updated_at: '2026-12-07T14:20:00.000Z',
    },
  },
  {
    id: 'demo-tkt-2',
    order_id: 'demo-ord-2',
    event_id: 'demo-evt-berlin',
    tier_id: 'tier-berlin-vip',
    ticket_code: 'LMG-4R7M-V3CT',
    attendee_name: 'Marcus Solis',
    attendee_email: 'marcus@solis.audio',
    attendee_dob: '1999-03-22',
    is_minor_ticket: false,
    requires_guardian_pass: false,
    status: 'checked_in',
    checked_in_at: '2026-12-06T22:14:00.000Z',
    created_at: '2026-12-05T19:40:00.000Z',
    tier_name: 'Backstage / Studio Lounge',
    event_title: 'FREQUENCY 01 // BERLIN',
    event_date: '2026-12-19T22:00:00.000Z',
    event_min_age: 16,
    event_country_code: 'DE',
    event_age_policy_code: 'de_16_curfew_muttizettel',
    event_curfew_time: '24:00',
    event_guardian_pass_enabled: true,
    event_max_minors_per_adult: 2,
    venue_name: 'Kraftwerk Sub-Hall (Secret Sector)',
    city: 'Berlin',
    guardian_pass: null,
  },
  {
    id: 'demo-tkt-3',
    order_id: 'demo-ord-3',
    event_id: 'demo-evt-berlin',
    tier_id: 'tier-berlin-ga',
    ticket_code: 'LMG-7N2D-6W8K',
    attendee_name: 'Sora Takahashi',
    attendee_email: 'sora@aoyamalab.jp',
    attendee_dob: '2001-08-19',
    is_minor_ticket: false,
    requires_guardian_pass: false,
    status: 'valid',
    checked_in_at: null,
    created_at: '2026-12-06T16:05:00.000Z',
    tier_name: 'General Admission // Wave 02',
    event_title: 'FREQUENCY 01 // BERLIN',
    event_date: '2026-12-19T22:00:00.000Z',
    event_min_age: 16,
    event_country_code: 'DE',
    event_age_policy_code: 'de_16_curfew_muttizettel',
    event_curfew_time: '24:00',
    event_guardian_pass_enabled: true,
    event_max_minors_per_adult: 2,
    venue_name: 'Kraftwerk Sub-Hall (Secret Sector)',
    city: 'Berlin',
    guardian_pass: null,
  },
];
