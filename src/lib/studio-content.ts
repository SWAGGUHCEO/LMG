/**
 * Single editable source of truth for Lemon Music Group STUDIO positioning,
 * Selected Proof & Brand Psychology Teardowns, and High-Ticket Offer Anchors.
 *
 * To replace any placeholder proof or outcome metric, edit this file directly.
 */

export interface StudioServiceItem {
  num: string;
  title: string;
  description: string;
}

export interface StudioProofTeardown {
  id: string;
  code: string;
  category: string;
  clientLabel: string;
  before: {
    label: string;
    caption: string;
    imageUrl: string | null;
  };
  after: {
    label: string;
    caption: string;
    imageUrl: string | null;
  };
  problem: string;
  fix: string;
  outcome: string;
  isPlaceholderMetric: boolean;
}

export interface StudioOfferAnchor {
  id: string;
  badge: string;
  title: string;
  price: string;
  cadence: string;
  summary: string;
  deliverables: string[];
  ctaLabel: string;
  inquiryValue: string;
  featured: boolean;
}

export const STUDIO_SERVICES: StudioServiceItem[] = [
  {
    num: '01',
    title: 'Creative Direction',
    description:
      'Visual identity, art direction, and cohesive brand worlds designed to stand apart.',
  },
  {
    num: '02',
    title: 'Executive Production',
    description:
      'Audio direction, music curation, and hands-on project leadership from concept to release.',
  },
  {
    num: '03',
    title: 'Brand Psychology',
    description:
      'Sharp audience positioning and clear messaging built to turn attention into demand.',
  },
];

export const STUDIO_PROOFS: StudioProofTeardown[] = [
  {
    id: 'proof-01',
    code: 'CASE 01',
    category: 'Brand Psychology Teardown',
    clientLabel: 'Independent Artist / Release Architecture',
    before: {
      label: 'BEFORE',
      caption: 'Fragmented visuals, generic release cover, unclear audience signal.',
      imageUrl: null,
    },
    after: {
      label: 'AFTER',
      caption: 'High-contrast editorial world, unified sonic & visual signature.',
      imageUrl: null,
    },
    problem:
      'Strong music buried inside safe category aesthetics—audiences scrolled past in under a second without encoding a distinct identity.',
    fix: 'Stripped competing visual noise, locked a single high-contrast color and typography code, and rebuilt the release narrative around scarcity and direct fan ownership.',
    outcome:
      '[Editable Metric Slot: e.g. +3.4× release-week saves & 100% sell-through on debut drop]',
    isPlaceholderMetric: true,
  },
  {
    id: 'proof-02',
    code: 'CASE 02',
    category: 'Signal & Positioning Audit',
    clientLabel: 'Cultural Label / Consumer Brand',
    before: {
      label: 'BEFORE',
      caption: 'Feature-heavy copy competing on price with commodity peers.',
      imageUrl: null,
    },
    after: {
      label: 'AFTER',
      caption: 'Sharp editorial positioning with selective high-ticket offer anchors.',
      imageUrl: null,
    },
    problem:
      'Prospects treated the brand as interchangeable because every touchpoint explained features instead of signaling taste and category authority.',
    fix: 'Restructured homepage hierarchy, eliminated cognitive friction, and introduced clear fixed-scope pricing anchors paired with direct qualification.',
    outcome:
      '[Editable Metric Slot: e.g. 2.2× average project value within 60 days of relaunch]',
    isPlaceholderMetric: true,
  },
  {
    id: 'proof-03',
    code: 'CASE 03',
    category: 'Executive Production & Live Drop',
    clientLabel: 'Nightlife Collective / Live Event IP',
    before: {
      label: 'BEFORE',
      caption: 'Generic third-party ticketing link with high buyer fees and drop-off.',
      imageUrl: null,
    },
    after: {
      label: 'AFTER',
      caption: 'Owned Pink/White drop page, ID-verified passes, and digital door flow.',
      imageUrl: null,
    },
    problem:
      'Event hype collapsed at checkout because generic ticketing pages diluted status and created friction for underage/guardian compliance at the door.',
    fix: 'Engineered an owned editorial drop page, built-in compliance flow, and scannable PDF passes—turning the ticket itself into a cultural artifact.',
    outcome:
      '[Editable Metric Slot: e.g. Sold out in 48 hours · 98% net ticket revenue retained]',
    isPlaceholderMetric: true,
  },
];

export const STUDIO_OFFERS: StudioOfferAnchor[] = [
  {
    id: 'offer-audit',
    badge: '01 / FIXED SCOPE',
    title: 'Signal & Perception Audit',
    price: '€2,500',
    cadence: 'Fixed · 7-day turnaround',
    summary:
      'A forensic teardown of your brand signal, audience perception, and conversion friction—delivered as an actionable positioning blueprint.',
    deliverables: [
      'Full visual, sonic & messaging perception audit',
      'Psychological friction teardown across web & socials',
      'Concrete 90-day positioning & rollout blueprint',
      '1-on-1 executive review session with Kingsley Poku',
    ],
    ctaLabel: 'Book Audit (€2,500)',
    inquiryValue: 'Signal & Perception Audit (€2,500 fixed)',
    featured: false,
  },
  {
    id: 'offer-architecture',
    badge: '02 / LIMITED QUARTERLY SLOTS',
    title: 'Full Creative Direction & Brand Architecture',
    price: 'From €5,000',
    cadence: 'Project or quarterly retainer',
    summary:
      'End-to-end creative direction, executive production, and brand psychology for artists and companies building unmistakable cultural presence.',
    deliverables: [
      'Complete visual identity & editorial art direction',
      'Executive audio/music & campaign leadership',
      'Conversion-engineered web & drop architecture',
      'Direct creative partnership across the full release cycle',
    ],
    ctaLabel: 'Apply for Quarter Slot',
    inquiryValue: 'Full Creative Direction & Brand Architecture (From €5,000)',
    featured: true,
  },
];
