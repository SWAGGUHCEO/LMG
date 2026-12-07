-- ============================================================================
-- Lemon Music Group — Supabase PostgreSQL Schema, RLS Policies & Storage
-- Run this entire script inside the Supabase SQL Editor (Free Tier Ready).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'organizer' check (role in ('user', 'organizer', 'admin')),
  stripe_account_id text unique,
  stripe_onboarding_complete boolean not null default false,
  zero_fee_tickets_remaining integer not null default 0 check (zero_fee_tickets_remaining >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically provision a profile when a user signs up via Email or Google
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    case
      when lower(coalesce(new.email, '')) = 'contact@lemonmusicgroup.com' then 'admin'
      else 'organizer'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any auth.users created before this schema was applied
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''),
  case
    when lower(coalesce(u.email, '')) = 'contact@lemonmusicgroup.com' then 'admin'
    else 'organizer'
  end
from auth.users u
on conflict (id) do update
set role = case
  when lower(excluded.email) = 'contact@lemonmusicgroup.com' then 'admin'
  else public.profiles.role
end;

-- ----------------------------------------------------------------------------
-- 2. STUDIO INQUIRIES (High-Ticket Creative Direction / Brand Psychology)
-- ----------------------------------------------------------------------------
create table if not exists public.studio_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  email text not null,
  identity_type text not null,
  bottleneck text not null,
  target_scale text,
  diagnosis_summary text,
  message text not null,
  priority_unlocked boolean not null default false,
  status text not null default 'new' check (status in ('new', 'reviewing', 'accepted', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_studio_inquiries_created_at
  on public.studio_inquiries (created_at desc);

-- ----------------------------------------------------------------------------
-- 3. EVENTS ("Connect the World" Event Drops)
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null unique,
  title text not null,
  subtitle text,
  description text not null default '',
  event_date timestamptz not null,
  doors_time text,
  venue_name text not null,
  city text not null,
  country text not null default 'International',
  cover_image_url text,
  currency text not null default 'EUR',
  status text not null default 'published' check (status in ('draft', 'published', 'sold_out', 'archived')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_slug on public.events (slug);
create index if not exists idx_events_organizer on public.events (organizer_id);
create index if not exists idx_events_status_date on public.events (status, event_date asc);

-- ----------------------------------------------------------------------------
-- 4. TICKET TIERS
-- ----------------------------------------------------------------------------
create table if not exists public.ticket_tiers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  quantity_total integer not null check (quantity_total > 0),
  quantity_sold integer not null default 0 check (quantity_sold >= 0 and quantity_sold <= quantity_total),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_ticket_tiers_event on public.ticket_tiers (event_id, sort_order asc);

-- Atomic ticket tier reservation (called from Stripe webhook via service role)
create or replace function public.increment_tier_sold(p_tier_id uuid, p_quantity integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_rows integer;
begin
  update public.ticket_tiers
  set quantity_sold = quantity_sold + p_quantity
  where id = p_tier_id
    and quantity_sold + p_quantity <= quantity_total;

  get diagnostics updated_rows = row_count;
  return updated_rows > 0;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. ORDERS (Stripe Connect Checkout Sessions)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  buyer_name text not null,
  buyer_email text not null,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  subtotal_cents integer not null default 0,
  platform_fee_cents integer not null default 0,
  total_cents integer not null default 0,
  currency text not null default 'EUR',
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_event on public.orders (event_id, created_at desc);
create index if not exists idx_orders_session on public.orders (stripe_checkout_session_id);

-- ----------------------------------------------------------------------------
-- 6. TICKETS (Unique Scannable QR Passes)
-- ----------------------------------------------------------------------------
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  tier_id uuid not null references public.ticket_tiers (id) on delete restrict,
  ticket_code text not null unique,
  attendee_name text not null,
  attendee_email text not null,
  status text not null default 'valid' check (status in ('valid', 'checked_in', 'cancelled')),
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_tickets_code on public.tickets (ticket_code);
create index if not exists idx_tickets_event on public.tickets (event_id, created_at desc);
create index if not exists idx_tickets_order on public.tickets (order_id);

-- ----------------------------------------------------------------------------
-- 7. UPDATED_AT TIMESTAMP HELPER
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_profiles_updated_at on public.profiles;
create trigger touch_profiles_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists touch_events_updated_at on public.events;
create trigger touch_events_updated_at
  before update on public.events
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 8. ROW-LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.studio_inquiries enable row level security;
alter table public.events enable row level security;
alter table public.ticket_tiers enable row level security;
alter table public.orders enable row level security;
alter table public.tickets enable row level security;

-- PROFILES
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- STUDIO INQUIRIES
drop policy if exists "Anyone can submit studio inquiry" on public.studio_inquiries;
create policy "Anyone can submit studio inquiry"
  on public.studio_inquiries for insert
  with check (true);

drop policy if exists "Admins read studio inquiries" on public.studio_inquiries;
create policy "Admins read studio inquiries"
  on public.studio_inquiries for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

drop policy if exists "Admins update studio inquiries" on public.studio_inquiries;
create policy "Admins update studio inquiries"
  on public.studio_inquiries for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- EVENTS
drop policy if exists "Public reads published events" on public.events;
create policy "Public reads published events"
  on public.events for select
  using (status in ('published', 'sold_out') or organizer_id = auth.uid());

drop policy if exists "Organizers create own events" on public.events;
create policy "Organizers create own events"
  on public.events for insert
  with check (organizer_id = auth.uid());

drop policy if exists "Organizers update own events" on public.events;
create policy "Organizers update own events"
  on public.events for update
  using (organizer_id = auth.uid())
  with check (organizer_id = auth.uid());

drop policy if exists "Organizers delete own events" on public.events;
create policy "Organizers delete own events"
  on public.events for delete
  using (organizer_id = auth.uid());

-- TICKET TIERS
drop policy if exists "Public reads tiers of visible events" on public.ticket_tiers;
create policy "Public reads tiers of visible events"
  on public.ticket_tiers for select
  using (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id
        and (e.status in ('published', 'sold_out') or e.organizer_id = auth.uid())
    )
  );

drop policy if exists "Organizers manage own event tiers" on public.ticket_tiers;
create policy "Organizers manage own event tiers"
  on public.ticket_tiers for all
  using (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id and e.organizer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id and e.organizer_id = auth.uid()
    )
  );

-- ORDERS (Organizers read orders for their own events; writes via service role webhook)
drop policy if exists "Organizers read own event orders" on public.orders;
create policy "Organizers read own event orders"
  on public.orders for select
  using (
    exists (
      select 1 from public.events e
      where e.id = orders.event_id and e.organizer_id = auth.uid()
    )
  );

-- TICKETS (Organizers read & check-in tickets for their own events)
drop policy if exists "Organizers read own event tickets" on public.tickets;
create policy "Organizers read own event tickets"
  on public.tickets for select
  using (
    exists (
      select 1 from public.events e
      where e.id = tickets.event_id and e.organizer_id = auth.uid()
    )
  );

drop policy if exists "Organizers update check-in status on own events" on public.tickets;
create policy "Organizers update check-in status on own events"
  on public.tickets for update
  using (
    exists (
      select 1 from public.events e
      where e.id = tickets.event_id and e.organizer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = tickets.event_id and e.organizer_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE BUCKET FOR EVENT COVERS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-covers',
  'event-covers',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

drop policy if exists "Public reads event cover images" on storage.objects;
create policy "Public reads event cover images"
  on storage.objects for select
  using (bucket_id = 'event-covers');

drop policy if exists "Authenticated organizers upload own event covers" on storage.objects;
create policy "Authenticated organizers upload own event covers"
  on storage.objects for insert
  with check (
    bucket_id = 'event-covers'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Organizers delete own event covers" on storage.objects;
create policy "Organizers delete own event covers"
  on storage.objects for delete
  using (
    bucket_id = 'event-covers'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
