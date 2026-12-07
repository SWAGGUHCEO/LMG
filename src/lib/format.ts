export const OWNER_ADMIN_EMAILS = [
  'contact@lemonmusicgroup.com',
  'kingsley.poku19@gmail.com',
] as const;

export function isOwnerAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return (OWNER_ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export function formatMoney(cents: number, currency = 'EUR'): string {
  if (cents === 0) return 'FREE';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function slugifyEventTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'event-drop'}-${suffix}`;
}

export function formatAgePolicy(minAge?: number | null): string {
  if (!minAge || minAge <= 0) return 'All Ages';
  return `${minAge}+`;
}

/**
 * Computes completed years of age on a given reference date (e.g. event date).
 * Parses YYYY-MM-DD strictly without timezone drift.
 */
export function calculateAgeOnDate(
  dobIso?: string | null,
  referenceIso?: string | null
): number | null {
  if (!dobIso) return null;
  const match = dobIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const birthYear = Number.parseInt(match[1], 10);
  const birthMonth = Number.parseInt(match[2], 10);
  const birthDay = Number.parseInt(match[3], 10);
  if (birthYear < 1900 || birthMonth < 1 || birthMonth > 12 || birthDay < 1 || birthDay > 31) {
    return null;
  }

  let refYear: number;
  let refMonth: number;
  let refDay: number;

  if (referenceIso) {
    const refMatch = referenceIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (refMatch) {
      refYear = Number.parseInt(refMatch[1], 10);
      refMonth = Number.parseInt(refMatch[2], 10);
      refDay = Number.parseInt(refMatch[3], 10);
    } else {
      const refDate = new Date(referenceIso);
      if (Number.isNaN(refDate.getTime())) return null;
      refYear = refDate.getUTCFullYear();
      refMonth = refDate.getUTCMonth() + 1;
      refDay = refDate.getUTCDate();
    }
  } else {
    const now = new Date();
    refYear = now.getFullYear();
    refMonth = now.getMonth() + 1;
    refDay = now.getDate();
  }

  let age = refYear - birthYear;
  if (refMonth < birthMonth || (refMonth === birthMonth && refDay < birthDay)) {
    age -= 1;
  }
  return age;
}

export function formatDobDisplay(dobIso?: string | null): string {
  if (!dobIso) return '—';
  const match = dobIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dobIso;
  return `${match[3]}.${match[2]}.${match[1]}`;
}
