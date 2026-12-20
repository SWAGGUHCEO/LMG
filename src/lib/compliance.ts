export type EventCountryCode = 'DE' | 'AT_CH' | 'UK' | 'US' | 'INTL';

export interface CountryConfig {
  code: EventCountryCode;
  label: string;
  shortLabel: string;
  defaultCountryName: string;
  defaultCurrency: 'EUR' | 'USD' | 'GBP';
  adultCompanionAge: 18 | 21;
  usesMuttizettel: boolean;
  withdrawalLaw: 'DE_EU' | 'UK_US';
}

export interface AgePolicyPreset {
  code: string;
  countryCode: EventCountryCode;
  label: string;
  shortBadge: string;
  minAge: number;
  adultAge: 18 | 21;
  allowMinorWithGuardian: boolean;
  guardianMandatoryBelowAge: number;
  curfewTime: string | null;
  description: string;
}

export const COUNTRY_OPTIONS: CountryConfig[] = [
  {
    code: 'DE',
    label: 'Germany (DE — § 5 JuSchG)',
    shortLabel: 'DE',
    defaultCountryName: 'Germany',
    defaultCurrency: 'EUR',
    adultCompanionAge: 18,
    usesMuttizettel: true,
    withdrawalLaw: 'DE_EU',
  },
  {
    code: 'AT_CH',
    label: 'Austria / Switzerland (AT/CH)',
    shortLabel: 'AT/CH',
    defaultCountryName: 'Austria',
    defaultCurrency: 'EUR',
    adultCompanionAge: 18,
    usesMuttizettel: false,
    withdrawalLaw: 'DE_EU',
  },
  {
    code: 'UK',
    label: 'United Kingdom (UK)',
    shortLabel: 'UK',
    defaultCountryName: 'United Kingdom',
    defaultCurrency: 'GBP',
    adultCompanionAge: 18,
    usesMuttizettel: false,
    withdrawalLaw: 'UK_US',
  },
  {
    code: 'US',
    label: 'United States (US)',
    shortLabel: 'US',
    defaultCountryName: 'United States',
    defaultCurrency: 'USD',
    adultCompanionAge: 21,
    usesMuttizettel: false,
    withdrawalLaw: 'UK_US',
  },
  {
    code: 'INTL',
    label: 'EU / International',
    shortLabel: 'EU / INTL',
    defaultCountryName: 'International',
    defaultCurrency: 'EUR',
    adultCompanionAge: 18,
    usesMuttizettel: false,
    withdrawalLaw: 'DE_EU',
  },
];

export const AGE_POLICIES_BY_COUNTRY: Record<EventCountryCode, AgePolicyPreset[]> = {
  DE: [
    {
      code: 'de_18_only',
      countryCode: 'DE',
      label: '18+ Only (§ 5 JuSchG)',
      shortBadge: '18+ · DE',
      minAge: 18,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description:
        'Strict 18+ admission under German youth protection law. Valid government photo ID required at entry.',
    },
    {
      code: 'de_16_curfew_muttizettel',
      countryCode: 'DE',
      label: '16+ (until 24:00 without guardian / later with Muttizettel)',
      shortBadge: '16+ · § 5 JuSchG',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 0,
      curfewTime: '24:00',
      description:
        '16–17 year olds admitted until 24:00 without a guardian, or past 24:00 with a signed § 5 JuSchG Muttizettel and linked 18+ adult companion.',
    },
    {
      code: 'de_under16_guardian_only',
      countryCode: 'DE',
      label: 'Under 16 (strictly with parent or 18+ guardian / Muttizettel)',
      shortBadge: 'U16 · Muttizettel',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 16,
      curfewTime: '24:00',
      description:
        'Under-16 guests require a parent or an 18+ designated guardian (Muttizettel) at all times. 16–17 year olds require a Muttizettel past 24:00.',
    },
  ],
  AT_CH: [
    {
      code: 'atch_18_only',
      countryCode: 'AT_CH',
      label: '18+ Only',
      shortBadge: '18+ · AT/CH',
      minAge: 18,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strict 18+ admission. Valid government photo ID required at the door.',
    },
    {
      code: 'atch_16_curfew_guardian',
      countryCode: 'AT_CH',
      label: '16+ (24:00 curfew / Guardian Pass for late stay)',
      shortBadge: '16+ · Guardian Pass',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 0,
      curfewTime: '24:00',
      description:
        '16–17 year olds subject to local youth curfew; Digital Guardian Pass with linked 18+ companion supported for late admission per venue policy.',
    },
    {
      code: 'atch_under16_guardian',
      countryCode: 'AT_CH',
      label: 'Under 16 (strictly with parent or 18+ guardian)',
      shortBadge: 'U16 · Guardian Pass',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 16,
      curfewTime: '24:00',
      description:
        'Minors under 16 must be accompanied by a parent or linked 18+ adult companion with signed parental authorization.',
    },
  ],
  UK: [
    {
      code: 'uk_18_only',
      countryCode: 'UK',
      label: '18+ Only',
      shortBadge: '18+ · UK',
      minAge: 18,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strict 18+ admission. Government photo ID required at entry (Challenge 25).',
    },
    {
      code: 'uk_16_only',
      countryCode: 'UK',
      label: '16+ Only',
      shortBadge: '16+ · UK',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strictly 16+ admission with valid government photo ID verification.',
    },
    {
      code: 'uk_14_accompanied_u16',
      countryCode: 'UK',
      label: '14+ (Under 16s accompanied by 18+ adult)',
      shortBadge: '14+ · U16 Guardian',
      minAge: 14,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 16,
      curfewTime: null,
      description:
        '14+ admission. Under-16 attendees must arrive and remain with a linked 18+ adult companion via Digital Guardian Pass.',
    },
    {
      code: 'uk_all_ages_guardian',
      countryCode: 'UK',
      label: 'All Ages (Guardian Pass optional)',
      shortBadge: 'All Ages · UK',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description:
        'All ages welcome. Under-18 guests can link an 18+ adult companion via Digital Guardian Pass.',
    },
  ],
  US: [
    {
      code: 'us_21_only',
      countryCode: 'US',
      label: '21+ Only',
      shortBadge: '21+ · US',
      minAge: 21,
      adultAge: 21,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strict 21+ admission. Valid government-issued photo ID required at the door.',
    },
    {
      code: 'us_18_only',
      countryCode: 'US',
      label: '18+ Only',
      shortBadge: '18+ · US',
      minAge: 18,
      adultAge: 21,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strict 18+ admission. Valid government-issued photo ID required at entry.',
    },
    {
      code: 'us_16_guardian',
      countryCode: 'US',
      label: '16+ (Parental Consent & Guardian Link optional)',
      shortBadge: '16+ · Consent Pass',
      minAge: 16,
      adultAge: 21,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description:
        '16+ admission. Under-18 guests may attach a Digital Parental Consent & 21+ Adult Companion link.',
    },
    {
      code: 'us_all_ages_guardian',
      countryCode: 'US',
      label: 'All Ages (Parental Consent & Guardian Link optional)',
      shortBadge: 'All Ages · US',
      minAge: 0,
      adultAge: 21,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description:
        'All ages welcome. Minors may attach a Digital Parental Consent & 21+ Adult Companion authorization.',
    },
  ],
  INTL: [
    {
      code: 'intl_18_only',
      countryCode: 'INTL',
      label: '18+ Only',
      shortBadge: '18+',
      minAge: 18,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strict 18+ admission. Government photo ID required at entry.',
    },
    {
      code: 'intl_16_only',
      countryCode: 'INTL',
      label: '16+ Only',
      shortBadge: '16+',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description: 'Strict 16+ admission. Government photo ID required at entry.',
    },
    {
      code: 'intl_14_accompanied_u16',
      countryCode: 'INTL',
      label: '14+ (Under 16s accompanied by 18+ adult)',
      shortBadge: '14+ · U16 Guardian',
      minAge: 14,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 16,
      curfewTime: null,
      description:
        '14+ admission. Under-16 guests must be accompanied by an 18+ adult with a linked Digital Guardian Pass.',
    },
    {
      code: 'intl_all_ages_guardian',
      countryCode: 'INTL',
      label: 'All Ages (Guardian Pass optional)',
      shortBadge: 'All Ages',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description:
        'Open to all ages. Under-18 guests can generate a Digital Guardian Pass linking an 18+ companion.',
    },
  ],
};

export function normalizeCountryCode(value?: string | null): EventCountryCode {
  const upper = (value || '').trim().toUpperCase();
  if (upper === 'DE' || upper === 'GERMANY' || upper === 'DEUTSCHLAND') return 'DE';
  if (
    upper === 'AT_CH' ||
    upper === 'AT' ||
    upper === 'CH' ||
    upper === 'AUSTRIA' ||
    upper === 'SWITZERLAND'
  ) {
    return 'AT_CH';
  }
  if (upper === 'UK' || upper === 'GB' || upper === 'UNITED KINGDOM') return 'UK';
  if (upper === 'US' || upper === 'USA' || upper === 'UNITED STATES') return 'US';
  return 'INTL';
}

export function getCountryConfig(countryCode?: string | null): CountryConfig {
  const normalized = normalizeCountryCode(countryCode);
  return COUNTRY_OPTIONS.find((c) => c.code === normalized) || COUNTRY_OPTIONS[0];
}

export function getDefaultPolicyForCountry(countryCode: EventCountryCode): AgePolicyPreset {
  return AGE_POLICIES_BY_COUNTRY[countryCode][0];
}

export function getAgePolicy(
  countryCode?: string | null,
  agePolicyCode?: string | null,
  fallbackMinAge = 18
): AgePolicyPreset {
  const normalized = normalizeCountryCode(countryCode);
  const presets = AGE_POLICIES_BY_COUNTRY[normalized] || AGE_POLICIES_BY_COUNTRY.DE;

  if (agePolicyCode) {
    const exact = presets.find((p) => p.code === agePolicyCode);
    if (exact) return exact;
    for (const list of Object.values(AGE_POLICIES_BY_COUNTRY)) {
      const anyMatch = list.find((p) => p.code === agePolicyCode);
      if (anyMatch) return anyMatch;
    }
  }

  // Fallback mapping for legacy events that only stored min_age
  if (fallbackMinAge >= 21) {
    return AGE_POLICIES_BY_COUNTRY.US[0];
  }
  if (fallbackMinAge >= 18) {
    return presets.find((p) => p.minAge === 18) || presets[0];
  }
  if (fallbackMinAge >= 16) {
    return presets.find((p) => p.minAge === 16) || presets[0];
  }
  if (fallbackMinAge > 0) {
    return presets.find((p) => p.minAge <= fallbackMinAge && p.allowMinorWithGuardian) || presets[presets.length - 1];
  }
  return presets[presets.length - 1];
}

export interface CheckoutLegalNotice {
  title: string;
  body: string;
  organizerRefundNote: string | null;
}

export function getCheckoutLegalNotice(
  countryCode?: string | null,
  refundPolicySummary?: string | null
): CheckoutLegalNotice {
  const config = getCountryConfig(countryCode);
  const trimmedRefund = refundPolicySummary?.trim() || null;

  if (config.withdrawalLaw === 'DE_EU') {
    return {
      title: 'Statutory Withdrawal Exclusion (§ 312g Abs. 2 Nr. 9 BGB / EU CRD)',
      body: 'For dated leisure and live event tickets, the statutory 14-day right of withdrawal (Widerrufsrecht) does not apply pursuant to § 312g Abs. 2 Nr. 9 BGB and Article 16(l) of the EU Consumer Rights Directive. Every ticket purchase is binding upon payment.',
      organizerRefundNote: trimmedRefund,
    };
  }

  return {
    title:
      config.code === 'US'
        ? 'Dated Event Ticket & Refund Terms (US)'
        : 'Dated Event Ticket & Refund Terms (UK)',
    body: 'Tickets are issued for a specific date and venue. All sales are final unless the event is cancelled or rescheduled, subject to applicable consumer protection law and the event organizer’s stated refund policy.',
    organizerRefundNote: trimmedRefund,
  };
}

export interface TicketComplianceBadge {
  badge: string;
  shortBadge: string;
  tone: 'adult' | 'curfew' | 'linked' | 'warning';
  detail: string;
  isMinor: boolean;
}

export function getTicketComplianceBadge(params: {
  countryCode?: string | null;
  agePolicyCode?: string | null;
  minAge?: number | null;
  curfewTime?: string | null;
  isMinorTicket?: boolean | null;
  requiresGuardianPass?: boolean | null;
  attendeeAgeOnEventDate?: number | null;
  guardianPass?: {
    companion_full_name?: string | null;
    companion_ticket_code?: string | null;
    status?: string | null;
  } | null;
}): TicketComplianceBadge {
  const country = normalizeCountryCode(params.countryCode);
  const policy = getAgePolicy(country, params.agePolicyCode, params.minAge ?? 18);
  const curfew = params.curfewTime || policy.curfewTime;
  const age = params.attendeeAgeOnEventDate ?? null;

  const isMinor = Boolean(
    params.isMinorTicket ||
      params.requiresGuardianPass ||
      (age !== null && age < 18) ||
      Boolean(params.guardianPass)
  );

  if (isMinor) {
    if (params.guardianPass?.companion_full_name) {
      const compName = params.guardianPass.companion_full_name.trim();
      return {
        badge: `U18 — GUARDIAN LINKED: ${compName}`,
        shortBadge: 'U18 — GUARDIAN LINKED',
        tone: 'linked',
        detail:
          country === 'DE'
            ? `Linked § 5 JuSchG companion: ${compName}. Present signed Muttizettel + original IDs at entry.`
            : `Linked adult companion: ${compName}. Present signed Guardian Pass + photo IDs at entry.`,
        isMinor: true,
      };
    }

    const mandatoryBelow = policy.guardianMandatoryBelowAge;
    if (
      params.requiresGuardianPass ||
      (mandatoryBelow > 0 && age !== null && age < mandatoryBelow)
    ) {
      return {
        badge: country === 'DE' ? 'U18 — MUTTIZETTEL REQUIRED' : 'U18 — GUARDIAN PASS REQUIRED',
        shortBadge: country === 'DE' ? 'MUTTIZETTEL REQUIRED' : 'GUARDIAN REQUIRED',
        tone: 'warning',
        detail:
          country === 'DE'
            ? 'No Muttizettel linked yet. Under-16 admission or stay past 24:00 requires a completed § 5 JuSchG Muttizettel with an 18+ companion.'
            : 'No Digital Guardian Pass linked yet. Complete the Parental Consent & Adult Companion form before entry.',
        isMinor: true,
      };
    }

    if (curfew) {
      return {
        badge: `U18 — ${curfew} CURFEW`,
        shortBadge: `U18 — ${curfew} CURFEW`,
        tone: 'curfew',
        detail:
          country === 'DE'
            ? `Unaccompanied 16–17 admission ends at ${curfew} (§ 5 JuSchG). Complete Muttizettel to stay later with an 18+ companion.`
            : `Youth curfew applies at ${curfew} without a linked adult companion.`,
        isMinor: true,
      };
    }

    return {
      badge: country === 'DE' ? 'U18 — MUTTIZETTEL READY' : 'U18 — GUARDIAN PASS READY',
      shortBadge: 'U18 — GUARDIAN PASS',
      tone: 'curfew',
      detail: 'Minor ticket holder. Complete the Digital Guardian Pass if accompanied by an authorized adult.',
      isMinor: true,
    };
  }

  if (policy.minAge >= 21) {
    return {
      badge: '21+',
      shortBadge: '21+',
      tone: 'adult',
      detail: 'Strict 21+ admission. Government photo ID check at door.',
      isMinor: false,
    };
  }
  if (policy.minAge >= 18) {
    return {
      badge: '18+',
      shortBadge: '18+',
      tone: 'adult',
      detail: 'Strict 18+ admission. Government photo ID check at door.',
      isMinor: false,
    };
  }
  if (policy.minAge > 0) {
    return {
      badge: `${policy.minAge}+`,
      shortBadge: `${policy.minAge}+`,
      tone: 'adult',
      detail: `${policy.minAge}+ admission with government photo ID check.`,
      isMinor: false,
    };
  }

  return {
    badge: 'ALL AGES',
    shortBadge: 'ALL AGES',
    tone: 'adult',
    detail: 'All ages admission. Government photo ID recommended for age-gated areas.',
    isMinor: false,
  };
}

export function getGuardianDocumentTitle(countryCode?: string | null): string {
  const normalized = normalizeCountryCode(countryCode);
  if (normalized === 'DE') {
    return 'Digital Muttizettel (§ 5 JuSchG)';
  }
  return 'Digital Guardian Pass & Parental Consent';
}
