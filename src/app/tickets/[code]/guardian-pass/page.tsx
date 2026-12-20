import { notFound } from 'next/navigation';
import { getAgePolicy, getCountryConfig, normalizeCountryCode } from '@/lib/compliance';
import { getTicketByCode } from '@/lib/events-data';
import { GuardianPassBuilderClient } from '@/components/tickets/GuardianPassBuilderClient';

export const dynamic = 'force-dynamic';

export default async function GuardianPassPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const { ticket, isDemo } = await getTicketByCode(code);

  if (!ticket) {
    notFound();
  }

  const countryCode = normalizeCountryCode(ticket.event_country_code || 'DE');
  const countryConfig = getCountryConfig(countryCode);
  const policy = getAgePolicy(
    countryCode,
    ticket.event_age_policy_code,
    ticket.event_min_age ?? 16
  );

  return (
    <GuardianPassBuilderClient
      ticket={ticket}
      initialGuardianPass={ticket.guardian_pass || null}
      countryConfig={countryConfig}
      policy={policy}
      isDemo={isDemo}
    />
  );
}
