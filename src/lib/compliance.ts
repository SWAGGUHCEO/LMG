export type EventCountryCode = 'DE' | 'AT_CH' | 'UK' | 'US' | 'INTL';

export interface CountryConfig {
  code: EventCountryCode;
  label: string;
  shortLabel: string;
  defaultCountryName: string;
  defaultCurrency: 'USD' | 'GBP';
  adultCompanionAge: 18 | 21;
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
    code: 'US',
    label: 'United States (US)',
    shortLabel: 'US',
    defaultCountryName: 'United States',
    defaultCurrency: 'USD',
    adultCompanionAge: 21,
    withdrawalLaw: 'UK_US',
  },
  {
    code: 'UK',
    label: 'United Kingdom (UK)',
    shortLabel: 'UK',
    defaultCountryName: 'United Kingdom',
    defaultCurrency: 'GBP',
    adultCompanionAge: 18,
    withdrawalLaw: 'UK_US',
  },
  {
    code: 'DE',
    label: 'Germany (DE — Youth Protection Law)',
    shortLabel: 'DE',
    defaultCountryName: 'Germany',
    defaultCurrency: 'USD',
    adultCompanionAge: 18,
    withdrawalLaw: 'DE_EU',
  },
  {
    code: 'AT_CH',
    label: 'Austria / Switzerland (AT/CH)',
    shortLabel: 'AT/CH',
    defaultCountryName: 'Austria',
    defaultCurrency: 'USD',
    adultCompanionAge: 18,
    withdrawalLaw: 'DE_EU',
  },
  {
    code: 'INTL',
    label: 'EU / International',
    shortLabel: 'INTL',
    defaultCountryName: 'International',
    defaultCurrency: 'USD',
    adultCompanionAge: 18,
    withdrawalLaw: 'DE_EU',
  },
];

export const AGE_POLICIES_BY_COUNTRY: Record<EventCountryCode, AgePolicyPreset[]> = {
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
      label: '16+ (Ages 16–17 require Parental Permission)',
      shortBadge: '16+ · Parental Consent',
      minAge: 16,
      adultAge: 21,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        '16+ admission. Attendees aged 16–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 21+ adult companion.',
    },
    {
      code: 'us_14_parental_consent',
      countryCode: 'US',
      label: '14+ (Ages 14–17 require Parental Permission)',
      shortBadge: '14+ · Parental Consent',
      minAge: 14,
      adultAge: 21,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        '14+ admission. Attendees aged 14–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 21+ adult companion.',
    },
    {
      code: 'us_all_ages_guardian',
      countryCode: 'US',
      label: 'All Ages (Under 18 requires Parental Permission)',
      shortBadge: 'All Ages · U18 Consent',
      minAge: 0,
      adultAge: 21,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        'Open to all ages. Any attendee under 18 requires signed Parental Permission (Digital Guardian Pass) and a linked 21+ adult companion.',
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
      label: '16+ (Ages 16–17 require Parental Permission)',
      shortBadge: '16+ · Parental Consent',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        '16+ admission. Attendees aged 16–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'uk_14_accompanied_u16',
      countryCode: 'UK',
      label: '14+ (Ages 14–17 require Parental Permission)',
      shortBadge: '14+ · Parental Consent',
      minAge: 14,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        '14+ admission. Attendees aged 14–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'uk_all_ages_guardian',
      countryCode: 'UK',
      label: 'All Ages (Under 18 requires Parental Permission)',
      shortBadge: 'All Ages · U18 Consent',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        'Open to all ages. All attendees under 18 require signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
  ],
  DE: [
    {
      code: 'de_18_only',
      countryCode: 'DE',
      label: '18+ Only (Youth Protection Law)',
      shortBadge: '18+ · DE',
      minAge: 18,
      adultAge: 18,
      allowMinorWithGuardian: false,
      guardianMandatoryBelowAge: 0,
      curfewTime: null,
      description:
        'Strict 18+ admission under local youth protection law. Valid government photo ID required at entry.',
    },
    {
      code: 'de_16_curfew_muttizettel',
      countryCode: 'DE',
      label: '16+ (Ages 16–17 strictly require Parental Permission & 18+ Guardian)',
      shortBadge: '16+ · Parental Consent',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: '24:00',
      description:
        '16+ admission. Attendees aged 16–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'de_14_parental_consent',
      countryCode: 'DE',
      label: '14+ (Ages 14–17 strictly require Parental Permission & 18+ Guardian)',
      shortBadge: '14+ · Parental Consent',
      minAge: 14,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: '24:00',
      description:
        '14+ admission. Attendees aged 14–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'de_under16_guardian_only',
      countryCode: 'DE',
      label: 'All Ages (Under 18 strictly requires Parental Permission & 18+ Guardian)',
      shortBadge: 'All Ages · U18 Consent',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: '24:00',
      description:
        'All under-18 guests strictly require signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion at entry.',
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
      label: '16+ (Ages 16–17 require Parental Permission & 18+ Guardian)',
      shortBadge: '16+ · Parental Consent',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: '24:00',
      description:
        '16+ admission. Attendees aged 16–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'atch_14_parental_consent',
      countryCode: 'AT_CH',
      label: '14+ (Ages 14–17 require Parental Permission & 18+ Guardian)',
      shortBadge: '14+ · Parental Consent',
      minAge: 14,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: '24:00',
      description:
        '14+ admission. Attendees aged 14–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'atch_under16_guardian',
      countryCode: 'AT_CH',
      label: 'All Ages (Under 18 requires Parental Permission & 18+ Guardian)',
      shortBadge: 'All Ages · U18 Consent',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: '24:00',
      description:
        'All minors under 18 must be accompanied by a parent or linked 18+ adult companion with signed Parental Permission.',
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
      label: '16+ (Ages 16–17 require Parental Permission)',
      shortBadge: '16+ · Parental Consent',
      minAge: 16,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        '16+ admission. Attendees aged 16–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'intl_14_accompanied_u16',
      countryCode: 'INTL',
      label: '14+ (Ages 14–17 require Parental Permission)',
      shortBadge: '14+ · Parental Consent',
      minAge: 14,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        '14+ admission. Attendees aged 14–17 are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked 18+ adult companion.',
    },
    {
      code: 'intl_all_ages_guardian',
      countryCode: 'INTL',
      label: 'All Ages (Under 18 requires Parental Permission)',
      shortBadge: 'All Ages · U18 Consent',
      minAge: 0,
      adultAge: 18,
      allowMinorWithGuardian: true,
      guardianMandatoryBelowAge: 18,
      curfewTime: null,
      description:
        'Open to all ages. Any guest under 18 must hold signed Parental Permission (Digital Guardian Pass) linking an 18+ companion.',
    },
  ],
};

export function normalizeCountryCode(value?: string | null): EventCountryCode {
  const upper = (value || '').trim().toUpperCase();
  if (upper === 'DE' || upper === 'GERMANY') return 'DE';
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
  const presets = AGE_POLICIES_BY_COUNTRY[normalized] || AGE_POLICIES_BY_COUNTRY.US;

  if (agePolicyCode) {
    const exact = presets.find((p) => p.code === agePolicyCode);
    if (exact) return exact;
    for (const list of Object.values(AGE_POLICIES_BY_COUNTRY)) {
      const anyMatch = list.find((p) => p.code === agePolicyCode);
      if (anyMatch) return anyMatch;
    }
  }

  if (fallbackMinAge >= 21) {
    return AGE_POLICIES_BY_COUNTRY.US[0];
  }
  if (fallbackMinAge >= 18) {
    return presets.find((p) => p.minAge === 18) || presets[0];
  }
  if (fallbackMinAge >= 16) {
    return presets.find((p) => p.minAge === 16) || presets[0];
  }
  if (fallbackMinAge >= 14) {
    return presets.find((p) => p.minAge === 14) || presets[presets.length - 1];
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
      title: 'EU / Dated-Event Statutory Withdrawal Exclusion',
      body: 'Under European Union consumer protection law for dated leisure and live event tickets (Article 16(l) EU Consumer Rights Directive), the statutory 14-day right of withdrawal does not apply. Every ticket purchase is binding upon payment confirmation.',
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
        detail: `Linked adult companion: ${compName}. Present signed Parental Permission (Guardian Pass) + original government photo IDs at entry.`,
        isMinor: true,
      };
    }

    return {
      badge: 'U18 — PARENTAL PERMISSION REQUIRED',
      shortBadge: 'PARENTAL CONSENT REQ.',
      tone: 'warning',
      detail: `Under-18 guests (ages 14–17) are ONLY admitted with signed Parental Permission (Digital Guardian Pass) and a linked ${policy.adultAge}+ adult companion.`,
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
      detail: `${policy.minAge}+ admission with government photo ID check (ages 14–17 require Parental Permission).`,
      isMinor: false,
    };
  }

  return {
    badge: 'ALL AGES',
    shortBadge: 'ALL AGES',
    tone: 'adult',
    detail: 'All ages admission. Under-18 guests require signed Parental Permission.',
    isMinor: false,
  };
}

export function getGuardianDocumentTitle(): string {
  return 'Digital Guardian Pass & Parental Permission';
}
