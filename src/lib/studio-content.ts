/**
 * Single editable source of truth for Lemon Music Group STUDIO positioning,
 * Selected Proof & Brand Psychology Teardowns, and the 3 Fixed Async Bundles ($99 / $249 / $289).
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
      'Audio direction, music curation, and structured release blueprints from concept to launch.',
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
      '[Editable Metric Slot: e.g. +3.4x release-week saves & 100% sell-through on debut drop]',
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
      caption: 'Sharp editorial positioning with clear fixed-scope bundles.',
      imageUrl: null,
    },
    problem:
      'Prospects treated the brand as interchangeable because every touchpoint explained features instead of signaling taste and category authority.',
    fix: 'Restructured homepage hierarchy, eliminated cognitive friction, and introduced clear fixed-scope bundles paired with direct qualification.',
    outcome:
      '[Editable Metric Slot: e.g. 2.2x conversion lift within 60 days of relaunch]',
    isPlaceholderMetric: true,
  },
  {
    id: 'proof-03',
    code: 'CASE 03',
    category: 'Release Rollout & Live Drop',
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
      'Event hype collapsed at checkout because generic ticketing pages diluted status and created friction for age and guardian checks at the door.',
    fix: 'Engineered an owned editorial drop page, built-in compliance flow, and scannable PDF passes—turning the ticket itself into a cultural artifact.',
    outcome:
      '[Editable Metric Slot: e.g. Sold out in 48 hours · 98% net ticket revenue retained]',
    isPlaceholderMetric: true,
  },
];

export const STUDIO_OFFERS: StudioOfferAnchor[] = [
  {
    id: 'bundle-audit',
    badge: '01 / SIGNAL AUDIT',
    title: 'Brand & Release Audit',
    price: '$99',
    cadence: 'Fixed · 48-hour async PDF delivery',
    summary:
      'A sharp written teardown of your brand signal, profiles, and audience perception—delivered asynchronously with immediate fixes you can execute this week.',
    deliverables: [
      'Written perception audit of Instagram, DSPs & web presence',
      'Top 5 psychological friction fixes to stop scroll drop-off',
      'Headline, artist/brand bio & positioning angle rewrites',
      'Actionable 14-day release & content execution checklist',
    ],
    ctaLabel: 'Order Audit ($99)',
    inquiryValue: 'Brand & Release Audit ($99)',
    featured: false,
  },
  {
    id: 'bundle-direction',
    badge: '02 / RELEASE IDENTITY',
    title: 'Release Direction & Rollout Kit',
    price: '$249',
    cadence: 'Fixed · 5-day async delivery',
    summary:
      'Complete visual direction and rollout architecture for your next single, EP, or product drop—built for instant recognition with zero calls required.',
    deliverables: [
      'Everything included in the Brand & Release Audit ($99)',
      'Custom visual moodboard, color palette & typography system',
      'Cover art creative brief + 3 social asset layout templates',
      '30-day rollout blueprint with teaser hooks & release sequence',
    ],
    ctaLabel: 'Order Direction Kit ($249)',
    inquiryValue: 'Release Direction & Rollout Kit ($249)',
    featured: false,
  },
  {
    id: 'bundle-complete',
    badge: '03 / COMPLETE BUNDLE',
    title: 'Full Brand, Rollout & Conversion Kit',
    price: '$289',
    cadence: 'Fixed · Priority 5-day async delivery',
    summary:
      'Our all-in-one async creative direction, brand psychology copywriting, and drop conversion system—everything required to launch with unmistakable authority.',
    deliverables: [
      'Everything included in the Release Direction & Rollout Kit ($249)',
      'Complete copywriting kit (bio, press blurb & landing page copy)',
      'Event drop or release page layout & pricing tier blueprint',
      'Priority async revision round on your finalized launch assets',
    ],
    ctaLabel: 'Order Complete Bundle ($289)',
    inquiryValue: 'Full Brand, Rollout & Conversion Kit ($289)',
    featured: true,
  },
];
