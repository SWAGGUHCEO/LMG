import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAgePolicy, getCountryConfig, normalizeCountryCode } from '@/lib/compliance';
import { DEMO_TICKETS } from '@/lib/demo-data';
import { getTicketByCode } from '@/lib/events-data';
import { calculateAgeOnDate } from '@/lib/format';
import { createAdminSupabase } from '@/lib/supabase/server';
import type { GuardianPassRecord } from '@/lib/types';

const guardianPassSchema = z.object({
  minorFullName: z.string().trim().min(2, 'Enter the minor attendee’s full legal name.').max(140),
  minorDob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the minor’s date of birth.'),
  minorAddress: z.string().trim().min(5, 'Enter the minor’s residential address.').max(260),
  parentFullName: z.string().trim().min(2, 'Enter the parent / legal guardian’s full name.').max(140),
  parentPhone: z.string().trim().min(6, 'Enter a reachable emergency phone number.').max(60),
  parentEmail: z.string().trim().email('Enter a valid parent email.').max(180).optional().or(z.literal('')),
  parentAddress: z.string().trim().min(5, 'Enter the parent / legal guardian’s address.').max(260),
  companionFullName: z.string().trim().min(2, 'Enter the adult companion’s full legal name.').max(140),
  companionDob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the companion’s date of birth.'),
  companionEmail: z.string().trim().email('Enter a valid companion email.').max(180).optional().or(z.literal('')),
  companionTicketQuery: z
    .string()
    .trim()
    .min(3, 'Enter the adult companion’s Ticket Code (LMG-...) or ticket email for this event.')
    .max(180),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const { ticket, isDemo } = await getTicketByCode(code);
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  const countryCode = normalizeCountryCode(ticket.event_country_code || 'DE');
  const countryConfig = getCountryConfig(countryCode);
  const policy = getAgePolicy(
    countryCode,
    ticket.event_age_policy_code,
    ticket.event_min_age ?? 16
  );

  return NextResponse.json({
    ticket,
    guardianPass: ticket.guardian_pass || null,
    countryConfig,
    policy,
    isDemo,
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const { ticket, isDemo } = await getTicketByCode(code);
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = guardianPassSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all required fields.' },
        { status: 400 }
      );
    }

    const countryCode = normalizeCountryCode(ticket.event_country_code || 'DE');
    const policy = getAgePolicy(
      countryCode,
      ticket.event_age_policy_code,
      ticket.event_min_age ?? 16
    );
    const maxMinorsPerAdult = Math.max(1, Math.min(4, ticket.event_max_minors_per_adult || 1));

    const minorAge = calculateAgeOnDate(parsed.data.minorDob, ticket.event_date);
    if (minorAge === null || minorAge < 0 || minorAge > 120) {
      return NextResponse.json({ error: 'Invalid minor date of birth.' }, { status: 400 });
    }
    if (policy.minAge > 0 && minorAge < policy.minAge) {
      return NextResponse.json(
        {
          error: `Event admission policy (${policy.label}) requires attendees to be at least ${policy.minAge} on the event date.`,
        },
        { status: 403 }
      );
    }

    const companionAge = calculateAgeOnDate(parsed.data.companionDob, ticket.event_date);
    if (companionAge === null || companionAge < policy.adultAge) {
      return NextResponse.json(
        {
          error: `Designated adult companion must be at least ${policy.adultAge} years old on the event date for ${countryCode} events.`,
        },
        { status: 400 }
      );
    }

    const queryRaw = parsed.data.companionTicketQuery.trim();
    const queryUpper = queryRaw.toUpperCase();

    // Demo mode support (local testing without Supabase credentials)
    if (isDemo) {
      const demoCompanion =
        DEMO_TICKETS.find(
          (t) =>
            t.event_id === ticket.event_id &&
            t.id !== ticket.id &&
            (t.ticket_code.toUpperCase() === queryUpper ||
              t.attendee_email.toLowerCase() === queryRaw.toLowerCase())
        ) || null;

      if (queryUpper === ticket.ticket_code.toUpperCase()) {
        return NextResponse.json(
          { error: 'The adult companion ticket must be a separate ticket from the minor’s ticket.' },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      const synthetic: GuardianPassRecord = {
        id: ticket.guardian_pass?.id || `demo-gp-${Date.now()}`,
        ticket_id: ticket.id,
        event_id: ticket.event_id,
        country_code: countryCode,
        minor_full_name: parsed.data.minorFullName,
        minor_dob: parsed.data.minorDob,
        minor_address: parsed.data.minorAddress,
        parent_full_name: parsed.data.parentFullName,
        parent_phone: parsed.data.parentPhone,
        parent_email: parsed.data.parentEmail || null,
        parent_address: parsed.data.parentAddress,
        parent_confirmation_token: 'demo-confirm-token-01',
        parent_confirmed_at: ticket.guardian_pass?.parent_confirmed_at || null,
        companion_full_name: parsed.data.companionFullName,
        companion_dob: parsed.data.companionDob,
        companion_email: parsed.data.companionEmail || demoCompanion?.attendee_email || null,
        companion_ticket_id: demoCompanion?.id || 'demo-tkt-2',
        companion_ticket_code: demoCompanion?.ticket_code || (queryUpper.startsWith('LMG-') ? queryUpper : 'LMG-4R7M-V3CT'),
        companion_ticket_status: demoCompanion?.status || 'valid',
        companion_checked_in_at: demoCompanion?.checked_in_at || null,
        status: ticket.guardian_pass?.parent_confirmed_at ? 'parent_confirmed' : 'pending_parent',
        created_at: ticket.guardian_pass?.created_at || now,
        updated_at: now,
      };

      return NextResponse.json({ guardianPass: synthetic, demo: true });
    }

    const admin = createAdminSupabase();
    if (!admin) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    // Look up companion ticket for the SAME event by ticket code or email
    interface CompanionTicketRow {
      id: string;
      ticket_code: string;
      attendee_name: string;
      attendee_email: string;
      attendee_dob: string | null;
      status: string;
      checked_in_at: string | null;
    }

    let companionTicket: CompanionTicketRow | null = null;

    if (queryUpper.startsWith('LMG-')) {
      const { data } = await admin
        .from('tickets')
        .select('id, ticket_code, attendee_name, attendee_email, attendee_dob, status, checked_in_at')
        .eq('event_id', ticket.event_id)
        .eq('ticket_code', queryUpper)
        .neq('status', 'cancelled')
        .single();
      companionTicket = (data as CompanionTicketRow | null) || null;
    } else {
      const { data } = await admin
        .from('tickets')
        .select('id, ticket_code, attendee_name, attendee_email, attendee_dob, status, checked_in_at')
        .eq('event_id', ticket.event_id)
        .ilike('attendee_email', queryRaw)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();
      companionTicket = (data as CompanionTicketRow | null) || null;
    }

    if (!companionTicket) {
      return NextResponse.json(
        {
          error:
            'No active adult companion ticket found for this event matching that Ticket Code or email. The adult companion must hold a valid ticket for the same event.',
        },
        { status: 404 }
      );
    }

    if (companionTicket.id === ticket.id) {
      return NextResponse.json(
        { error: 'The adult companion ticket must be a separate ticket from the minor’s ticket.' },
        { status: 400 }
      );
    }

    if (companionTicket.attendee_dob) {
      const ticketHolderAge = calculateAgeOnDate(companionTicket.attendee_dob, ticket.event_date);
      if (ticketHolderAge !== null && ticketHolderAge < policy.adultAge) {
        return NextResponse.json(
          {
            error: `The linked ticket (${companionTicket.ticket_code}) belongs to someone under ${policy.adultAge} on the event date and cannot act as an adult companion.`,
          },
          { status: 400 }
        );
      }
    }

    // Enforce max_minors_per_adult cap
    const { count: linkedCount } = await admin
      .from('guardian_passes')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', ticket.event_id)
      .eq('companion_ticket_id', companionTicket.id)
      .neq('ticket_id', ticket.id)
      .neq('status', 'revoked');

    if ((linkedCount || 0) >= maxMinorsPerAdult) {
      return NextResponse.json(
        {
          error: `Companion ticket ${companionTicket.ticket_code} has already reached this event’s limit of ${maxMinorsPerAdult} minor(s) per adult companion.`,
        },
        { status: 409 }
      );
    }

    // Preserve existing parent confirmation token if already created
    const { data: existingPass } = await admin
      .from('guardian_passes')
      .select('id, parent_confirmation_token, parent_confirmed_at, status')
      .eq('ticket_id', ticket.id)
      .maybeSingle();

    const confirmToken =
      (existingPass?.parent_confirmation_token as string | null) ||
      crypto.randomBytes(18).toString('base64url');

    const { data: saved, error: saveErr } = await admin
      .from('guardian_passes')
      .upsert(
        {
          ticket_id: ticket.id,
          event_id: ticket.event_id,
          country_code: countryCode,
          minor_full_name: parsed.data.minorFullName,
          minor_dob: parsed.data.minorDob,
          minor_address: parsed.data.minorAddress,
          parent_full_name: parsed.data.parentFullName,
          parent_phone: parsed.data.parentPhone,
          parent_email: parsed.data.parentEmail || null,
          parent_address: parsed.data.parentAddress,
          parent_confirmation_token: confirmToken,
          companion_full_name: parsed.data.companionFullName,
          companion_dob: parsed.data.companionDob,
          companion_email: parsed.data.companionEmail || companionTicket.attendee_email || null,
          companion_ticket_id: companionTicket.id,
          companion_ticket_code: companionTicket.ticket_code,
          status: existingPass?.parent_confirmed_at ? 'parent_confirmed' : 'pending_parent',
        },
        { onConflict: 'ticket_id' }
      )
      .select('*')
      .single();

    if (saveErr || !saved) {
      return NextResponse.json(
        { error: saveErr?.message || 'Failed to save Digital Guardian Pass.' },
        { status: 500 }
      );
    }

    // Mark ticket clearly as minor/guardian-linked for door check-in & PDF badge
    await admin
      .from('tickets')
      .update({
        is_minor_ticket: true,
        requires_guardian_pass: true,
      })
      .eq('id', ticket.id);

    return NextResponse.json({
      guardianPass: {
        ...saved,
        companion_ticket_status: companionTicket.status,
        companion_checked_in_at: companionTicket.checked_in_at,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Invalid guardian pass request.' }, { status: 400 });
  }
}
