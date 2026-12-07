import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';
import { isOwnerAdminEmail, slugifyEventTitle } from '@/lib/format';

const tierSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(400).nullable().optional(),
  price_cents: z.number().int().min(0).max(5000000),
  quantity_total: z.number().int().min(1).max(100000),
  sort_order: z.number().int().min(0).default(0),
});

const createEventSchema = z.object({
  title: z.string().min(2).max(160),
  subtitle: z.string().max(220).nullable().optional(),
  description: z.string().max(4000).default(''),
  event_date: z.string().datetime(),
  doors_time: z.string().max(40).nullable().optional(),
  venue_name: z.string().min(1).max(160),
  city: z.string().min(1).max(100),
  country: z.string().min(1).max(100).default('Germany'),
  currency: z.enum(['EUR', 'USD', 'GBP']).default('EUR'),
  min_age: z.number().int().min(0).max(99).default(0),
  cover_image_url: z.string().url().nullable().optional(),
  tiers: z.array(tierSchema).min(1).max(10),
});

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ events: [] });
  }

  const { data, error } = await supabase
    .from('events')
    .select('*, ticket_tiers(*)')
    .in('status', ['published', 'sold_out'])
    .order('event_date', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ events: data || [] });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please check event details and ticket tiers.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    if (admin) {
      await admin.from('profiles').upsert(
        {
          id: user.id,
          email: user.email || '',
          full_name:
            (user.user_metadata?.full_name as string) ||
            (user.user_metadata?.name as string) ||
            '',
          role: isOwnerAdminEmail(user.email) ? 'admin' : 'organizer',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    }

    const slug = slugifyEventTitle(parsed.data.title);

    const { data: eventRow, error: eventErr } = await supabase
      .from('events')
      .insert({
        organizer_id: user.id,
        slug,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle ?? null,
        description: parsed.data.description,
        event_date: parsed.data.event_date,
        doors_time: parsed.data.doors_time ?? null,
        venue_name: parsed.data.venue_name,
        city: parsed.data.city,
        country: parsed.data.country,
        currency: parsed.data.currency,
        min_age: parsed.data.min_age,
        cover_image_url: parsed.data.cover_image_url ?? null,
        status: 'published',
      })
      .select('*')
      .single();

    if (eventErr || !eventRow) {
      return NextResponse.json(
        { error: eventErr?.message || 'Failed to create event.' },
        { status: 500 }
      );
    }

    const tierInserts = parsed.data.tiers.map((tier, idx) => ({
      event_id: eventRow.id,
      name: tier.name,
      description: tier.description ?? null,
      price_cents: tier.price_cents,
      quantity_total: tier.quantity_total,
      sort_order: idx,
      is_active: true,
    }));

    const { data: tierRows, error: tierErr } = await supabase
      .from('ticket_tiers')
      .insert(tierInserts)
      .select('*');

    if (tierErr) {
      return NextResponse.json({ error: tierErr.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        event: {
          ...eventRow,
          ticket_tiers: tierRows || [],
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid event payload.' }, { status: 400 });
  }
}
